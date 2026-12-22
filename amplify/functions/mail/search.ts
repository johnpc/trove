import type { SecretRow } from './handlers';
import type { IncomingMessage } from './incoming';
import { ownedMailboxes, type OwnedPages } from './ownedMailboxes';
import type { MessagePlace } from './places';
import type { CollectClient } from './searchCollect';
import type { Collector, FoundRow } from './searchHits';
import { searchMailbox } from './searchMailbox';
import { searchWords } from './searchWords';

type Reply<T> = Promise<{ data: T; errors?: readonly { message: string }[] }>;
/** The reads a search makes; the data client has them, tests fake them. */
export interface SearchClient
  extends CollectClient, OwnedPages<{ id: string; provider?: string | null }> {
  models: CollectClient['models'] &
    OwnedPages<{ id: string; provider?: string | null }>['models'] & {
      MailboxSecret: {
        listMailboxSecretByMailboxId(key: { mailboxId: string }): Reply<SecretRow[]>;
      };
      Folder: {
        listFolderByMailboxId(
          key: { mailboxId: string },
          opts: { limit: number },
        ): Reply<{ externalId: string }[]>;
      };
    };
}

export interface SearchDeps {
  /** Run the provider's search for these words (IMAP: over these folders) and
   * hand the hits to `collect` while the provider is still open. */
  search(
    secret: SecretRow,
    words: string[],
    folders: string[],
    collect: Collector,
  ): Promise<FoundRow[]>;
  /** Write one found message as a row of the mailbox (kept when its sender is known). */
  importOne(
    mailbox: { id: string; owner: string },
    m: IncomingMessage,
    place: MessagePlace,
    kept: boolean,
  ): Promise<string | null>;
  knownSenders(owner: string): Promise<Set<string>>;
  log?: (s: string) => void;
  now?: () => number;
}

/** AppSync gives a resolver 30 s; what is found by then is the answer. */
const BUDGET_MS = 22_000;

const newestFirst = (rows: FoundRow[]) =>
  [...rows].sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));

/** searchMail(query, mailboxId?): the caller's mailboxes (or the one named)
 * searched AT THE PROVIDER — Gmail's own search, IMAP TEXT — and every hit
 * answered as a Trove row, imported first if Trove had never pulled it. A
 * mailbox that fails or runs out of time contributes what it had; the rest
 * still answer. Demo mailboxes have no provider and nothing to add. */
export async function searchMail(
  client: SearchClient,
  owner: string,
  args: { query: string; mailboxId?: string | null },
  deps: SearchDeps,
): Promise<FoundRow[]> {
  const words = searchWords(args.query);
  if (words.length === 0) return [];
  const now = deps.now ?? Date.now;
  const deadline = now() + BUDGET_MS;
  const left = () => deadline - now();
  const mailboxes = (await ownedMailboxes(client, owner)).filter(
    (m) => !args.mailboxId || m.id === args.mailboxId,
  );
  const known = await deps.knownSenders(owner);
  const perMailbox = await Promise.all(
    mailboxes.map((mb) =>
      searchMailbox(client, { id: mb.id, owner }, words, { ...deps, known, left }),
    ),
  );
  const seen = new Set<string>();
  return newestFirst(perMailbox.flat()).filter((r) => !seen.has(r.id) && seen.add(r.id));
}
