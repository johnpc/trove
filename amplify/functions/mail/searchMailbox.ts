import type { SearchClient, SearchDeps } from './search';
import { collectHits, newQuota } from './searchCollect';
import type { Collector, FoundRow } from './searchHits';

/** Rows per mailbox, and how many of them may be read whole and imported. */
const MAX_ROWS = 25;
const MAX_IMPORTS = 12;

/** One mailbox's search: its credentials, the folders Trove knows of it, the
 * provider's hits collected into rows. A mailbox with no provider (demo) has
 * nothing to add; one that fails is logged and adds nothing, so the others
 * still answer. */
export async function searchMailbox(
  client: SearchClient,
  mailbox: { id: string; owner: string },
  words: string[],
  deps: SearchDeps & { known: ReadonlySet<string>; left: () => number },
): Promise<FoundRow[]> {
  try {
    const secret = (
      await client.models.MailboxSecret.listMailboxSecretByMailboxId({ mailboxId: mailbox.id })
    ).data[0];
    if (!secret) return [];
    const folders = (
      await client.models.Folder.listFolderByMailboxId({ mailboxId: mailbox.id }, { limit: 100 })
    ).data.map((f) => f.externalId);
    const quota = newQuota();
    const collect: Collector = (hits, concurrency) =>
      collectHits(
        client,
        mailbox.id,
        hits,
        {
          importOne: (m, place) =>
            deps.importOne(mailbox, m, place, deps.known.has(m.fromAddress.toLowerCase())),
          left: deps.left,
          max: MAX_ROWS,
          maxImports: MAX_IMPORTS,
          quota,
        },
        concurrency,
      );
    return await deps.search(secret, words, folders, collect);
  } catch (e) {
    (deps.log ?? console.log)(
      `search failed ${mailbox.id}: ${e instanceof Error ? e.message : String(e)}`,
    );
    return [];
  }
}
