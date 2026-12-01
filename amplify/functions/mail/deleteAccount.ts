import { allPages, fail } from './data';
import { removeMailbox, type RemoveClient } from './removeMailbox';

type Page<T> = Promise<{
  data: T[];
  nextToken?: string | null;
  errors?: readonly { message: string }[];
}>;
type ById = { id: string };
type OwnerFilter = { owner: { eq: string } };

/** What deleting an account touches beyond its mailboxes: the known senders. */
export interface DeleteAccountClient extends RemoveClient {
  models: RemoveClient['models'] & {
    KnownSender: {
      list(opts: { filter: OwnerFilter; limit: number; nextToken?: string }): Page<ById>;
      delete(key: ById): Promise<{ errors?: readonly { message: string }[] }>;
    };
  };
}

const PAGE = { limit: 200 } as const;

/** Everything Trove holds for the caller leaves: each mailbox with its mail,
 * folders and credentials (removeMailbox, one at a time), then the known
 * senders. The sign-in itself is the client's to delete once this returns, so
 * a crash mid-way leaves an account that can run this again — never data with
 * no sign-in left to reach it. Nothing changes at any provider. */
export async function deleteAccount(client: DeleteAccountClient, owner: string) {
  const { Mailbox, KnownSender } = client.models;
  const mailboxes = await allPages(
    () => Mailbox.listMailboxByOwner({ owner }, PAGE),
    (nextToken) => Mailbox.listMailboxByOwner({ owner }, { ...PAGE, nextToken }),
  );
  for (const mb of mailboxes) await removeMailbox(client, owner, mb.id);
  // KnownSender has no owner index; a filtered scan is fine for a one-time purge
  // (DynamoDB applies the limit before the filter — hence every page is read).
  const filter: OwnerFilter = { owner: { eq: owner } };
  const senders = await allPages(
    () => KnownSender.list({ filter, ...PAGE }),
    (nextToken) => KnownSender.list({ filter, ...PAGE, nextToken }),
  );
  for (const s of senders) fail((await KnownSender.delete({ id: s.id })).errors);
  return true;
}
