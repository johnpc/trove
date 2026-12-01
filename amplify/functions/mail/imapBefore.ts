import type { ImapSession } from './imapSession';

/** INBOX UIDs of mail received before the cutoff, the server's own answer. */
export async function inboxUidsBefore(client: ImapSession, cutoffIso: string): Promise<number[]> {
  const box = await client.mailboxOpen('INBOX');
  if (box.exists === 0) return [];
  const found = await client.search({ before: new Date(cutoffIso) }, { uid: true });
  return found ? found : [];
}

/** Those UIDs minus the messages whose Message-ID the caller wants left alone
 * (Trove's kept mail). Envelopes are fetched only when there is something to
 * exclude. */
export async function exceptMessageIds(
  client: ImapSession,
  uids: number[],
  except: ReadonlySet<string>,
): Promise<number[]> {
  if (uids.length === 0 || except.size === 0) return uids;
  const fetched = await client.fetchAll(uids, { uid: true, envelope: true }, { uid: true });
  const spare = new Set(
    fetched
      .filter((f) => f.envelope?.messageId && except.has(f.envelope.messageId))
      .map((f) => f.uid),
  );
  return uids.filter((u) => !spare.has(u));
}

/** Moves in slices: one enormous MOVE can time out on a slow server. */
const SLICE = 500;
export async function moveUids(client: ImapSession, uids: number[], to: string): Promise<void> {
  for (let i = 0; i < uids.length; i += SLICE)
    await client.messageMove(uids.slice(i, i + SLICE), to, { uid: true });
}
