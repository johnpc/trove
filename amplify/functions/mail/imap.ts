import { withSession, type ImapFetched, type ImapSession } from './imapSession';
import { parseRaw } from './parseRaw';
import { ARCHIVE_FOLDERS, foldersOnce, inboxReadOnce, SENT_FOLDERS } from './imapFolders';
import type { IncomingMessage, MailProvider, PullResult } from './types';

export { SENT_FOLDERS } from './imapFolders';

const FIRST_PULL = 50;
export async function firstExisting(client: ImapSession, candidates: string[]) {
  const paths = new Set((await client.list()).map((m) => m.path));
  return candidates.find((c) => paths.has(c)) ?? null;
}

/** INBOX UIDs for the given Message-IDs (the stable identity across moves). */
async function findByMessageId(client: ImapSession, folder: string, ids: string[]) {
  await client.mailboxOpen(folder);
  const uids: number[] = [];
  for (const id of ids) {
    const found = await client.search({ header: { 'message-id': id } }, { uid: true });
    if (found) uids.push(...found);
  }
  return uids;
}

/** New INBOX mail above the cursor (or the recent tail on a first pull). */
async function pullOnce(client: ImapSession, cursor: string | null): Promise<PullResult> {
  const box = await client.mailboxOpen('INBOX');
  const since = cursor ? Number(cursor) : 0;
  const firstRange = `${Math.max(1, box.exists - FIRST_PULL + 1)}:*`;
  const range = since > 0 ? `${since + 1}:*` : firstRange;
  const query = { uid: true, flags: true, source: true };
  const fetched = box.exists === 0 ? [] : await client.fetchAll(range, query, { uid: since > 0 });
  const fresh = fetched.filter((f) => f.uid > since && f.source);
  const messages: IncomingMessage[] = [];
  for (const f of fresh) messages.push(await parseRaw(f.uid, f.source as Buffer, f.flags));
  const top = Math.max(since, ...fetched.map((f) => f.uid));
  return { messages, cursor: String(top) };
}

/** Distinct To/Cc recipients across fetched envelopes. */
function recipientsOf(fetched: ImapFetched[]) {
  const out = new Map<string, string | null>();
  for (const f of fetched) {
    const people = [...(f.envelope?.to ?? []), ...(f.envelope?.cc ?? [])];
    for (const a of people) {
      const address = a.address?.toLowerCase();
      if (address && !out.has(address)) out.set(address, a.name ?? null);
    }
  }
  return [...out].map(([address, name]) => ({ address, name }));
}

async function sentOnce(client: ImapSession) {
  const folder = await firstExisting(client, SENT_FOLDERS);
  if (!folder) return [];
  const box = await client.mailboxOpen(folder);
  if (box.exists === 0) return [];
  const range = `${Math.max(1, box.exists - 99)}:*`;
  return recipientsOf(await client.fetchAll(range, { uid: true, envelope: true }));
}

async function moveAll(client: ImapSession, from: string, to: string, ids: string[]) {
  const uids = await findByMessageId(client, from, ids);
  if (uids.length) await client.messageMove(uids, to, { uid: true });
}

/** Any IMAP account as a MailProvider. Messages are identified by Message-ID
 * (stable across folder moves); the cursor is the highest INBOX UID seen. */
export function imapProvider(open: () => ImapSession): MailProvider {
  return {
    pullInbox: (cursor) => withSession(open, (c) => pullOnce(c, cursor)),
    sentRecipients: () => withSession(open, sentOnce),
    archive: (ids) =>
      withSession(open, async (c) => {
        const dest = (await firstExisting(c, ARCHIVE_FOLDERS)) ?? 'Archive';
        await moveAll(c, 'INBOX', dest, ids);
      }),
    restore: (ids) =>
      withSession(open, async (c) => {
        const src = await firstExisting(c, ARCHIVE_FOLDERS);
        if (src) await moveAll(c, src, 'INBOX', ids);
      }),
    markRead: (ids, read, where) =>
      withSession(open, async (c) => {
        const folder = where.archived
          ? ((await firstExisting(c, ARCHIVE_FOLDERS)) ?? 'INBOX')
          : (where.folder ?? 'INBOX');
        const uids = await findByMessageId(c, folder, ids);
        if (!uids.length) return;
        if (read) await c.messageFlagsAdd(uids, ['\\Seen'], { uid: true });
        else await c.messageFlagsRemove(uids, ['\\Seen'], { uid: true });
      }),
    folders: () => withSession(open, foldersOnce),
    inboxReadStates: () => withSession(open, inboxReadOnce),
    move: (ids, from, to) =>
      withSession(open, (c) => moveAll(c, from ?? 'INBOX', to ?? 'INBOX', ids)),
  };
}
