import { firstExisting } from './imap';
import { ARCHIVE_FOLDERS } from './imapFolders';
import type { ImapSession } from './imapSession';
import { parseRaw } from './parseRaw';
import type { MessagePlace } from './places';
import type { Hit } from './searchHits';
import { imapTextQuery } from './searchWords';

/** How many folders one search opens: INBOX, the archive, Sent and the first
 * few of the user's own. Every folder is a SEARCH round trip on a server that
 * may be slow, and the budget is the caller's. */
const MAX_FOLDERS = 8;

/** The folders to search, in the order that matters most: INBOX, the archive
 * (where the sweep puts mail), then the mailbox's own folders as Trove lists
 * them (Sent among them). */
export async function imapSearchFolders(c: ImapSession, known: string[]): Promise<string[]> {
  const archive = await firstExisting(c, ARCHIVE_FOLDERS);
  const out: string[] = ['INBOX'];
  for (const f of [archive, ...known]) if (f && !out.includes(f)) out.push(f);
  return out.slice(0, MAX_FOLDERS);
}

const placeOf = (folder: string, archive: string | null): MessagePlace =>
  folder === 'INBOX'
    ? { archived: false, folder: null }
    : folder === archive
      ? { archived: true, folder: null }
      : { archived: false, folder };

const stamp = (d: Date | string | undefined) => (d ? new Date(d).getTime() || 0 : 0);

/** One folder's hits: the server's TEXT search (headers and body), the newest
 * `max` of them by UID, with their envelopes so the row Trove may already hold
 * can be found by Message-ID before anything is read in full. */
async function folderHits(c: ImapSession, folder: string, words: string[], max: number) {
  const box = await c.mailboxOpen(folder);
  if (box.exists === 0) return [];
  const uids = ((await c.search(imapTextQuery(words), { uid: true })) || [])
    .sort((a, b) => b - a)
    .slice(0, max);
  if (!uids.length) return [];
  return c.fetchAll(uids, { uid: true, envelope: true }, { uid: true });
}

/** Every searched folder's hits, newest first across folders. A hit loads
 * itself by opening its folder again and reading the message whole. */
export async function imapHits(
  c: ImapSession,
  words: string[],
  folders: string[],
  max: number,
): Promise<Hit[]> {
  const archive = await firstExisting(c, ARCHIVE_FOLDERS);
  const found: (Hit & { at: number })[] = [];
  for (const folder of folders) {
    for (const f of await folderHits(c, folder, words, max)) {
      found.push({
        externalId: f.envelope?.messageId ?? `uid:${f.uid}`,
        at: stamp(f.envelope?.date),
        load: async () => {
          await c.mailboxOpen(folder);
          const [full] = await c.fetchAll(
            [f.uid],
            { uid: true, source: true, flags: true },
            { uid: true },
          );
          if (!full?.source) throw new Error('This message is no longer at the provider.');
          return {
            message: await parseRaw(f.uid, full.source, full.flags),
            place: placeOf(folder, archive),
          };
        },
      });
    }
  }
  return found.sort((a, b) => b.at - a.at).map(({ at: _at, ...hit }) => hit);
}
