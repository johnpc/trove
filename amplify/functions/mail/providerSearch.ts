import { caller } from './gmail';
import type { GoogleApp } from './gmailAuth';
import { gmailHits } from './gmailSearch';
import type { SecretRow } from './handlers';
import { imapHits, imapSearchFolders } from './imapSearch';
import { fromProvider, type BytesDeps } from './providerFetch';
import type { Collector, FoundRow } from './searchHits';

/** Hits a provider is asked for at most: Gmail's page, and per IMAP folder. */
const MAX_HITS = 25;

/** One mailbox's search at its provider, the hits collected (loaded, imported)
 * while the provider is still open — an IMAP session must be, for a hit to
 * read itself. */
export function providerSearch(
  secret: SecretRow,
  google: GoogleApp,
  words: string[],
  folders: string[],
  collect: Collector,
  deps: BytesDeps = {},
): Promise<FoundRow[]> {
  return fromProvider(
    secret,
    google,
    {
      gmail: async (token, f) => collect(await gmailHits(caller(token, f), words, MAX_HITS)),
      imap: async (c) =>
        collect(await imapHits(c, words, await imapSearchFolders(c, folders), MAX_HITS)),
    },
    deps,
  );
}
