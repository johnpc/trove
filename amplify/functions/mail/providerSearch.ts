import { caller } from './gmail';
import type { GoogleApp } from './gmailAuth';
import { gmailHits } from './gmailSearch';
import type { SecretRow } from './handlers';
import { imapHits, imapSearchFolders } from './imapSearch';
import { withSession } from './imapSession';
import { pool } from './pool';
import { fromProvider, imapOpener, type BytesDeps } from './providerFetch';
import type { Collector, FoundRow } from './searchHits';

/** Hits a provider is asked for at most: Gmail's page, and per IMAP folder. */
const MAX_HITS = 25;
/** Gmail loads are independent HTTP calls: this many at once. */
const GMAIL_LOADS = 4;
/** IMAP folders searched side by side, each on its own connection (a session's
 * open folder is state, so one session cannot serve two folders at once). */
const IMAP_SESSIONS = 4;

/** One mailbox's search at its provider, the hits collected (loaded, imported)
 * while the provider is still open — an IMAP session must be, for a hit to
 * read itself. IMAP searches every folder on its own connection at once, so a
 * slow Archive costs the wait of one folder, not the sum of them. */
export async function providerSearch(
  secret: SecretRow,
  google: GoogleApp,
  words: string[],
  folders: string[],
  collect: Collector,
  deps: BytesDeps = {},
): Promise<FoundRow[]> {
  const open = imapOpener(secret, deps);
  if (open) {
    const toSearch = await withSession(open, (c) => imapSearchFolders(c, folders));
    const perFolder = await pool(toSearch, IMAP_SESSIONS, (folder) =>
      withSession(open, async (c) => collect(await imapHits(c, words, [folder], MAX_HITS), 1)),
    );
    return perFolder.flat();
  }
  return fromProvider(
    secret,
    google,
    {
      gmail: async (token, f) =>
        collect(await gmailHits(caller(token, f), words, MAX_HITS), GMAIL_LOADS),
      imap: () => Promise.resolve([]),
    },
    deps,
  );
}
