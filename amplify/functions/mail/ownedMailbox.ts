/** A function reads Mailbox rows with IAM, and the `owner` field is readable by
 * the owner alone — so `get(...).data.owner` is always empty for a function,
 * and comparing it to the caller said "Mailbox not found" to every caller (seen
 * live: the clean-up and Send both failed that way). A FILTER is evaluated on
 * the stored item, so listing by id AND owner answers "is this theirs?"
 * without reading the field. */
type Reply<T> = Promise<{ data: T; errors?: readonly { message: string }[] }>;

export interface OwnedLookup<Row> {
  models: {
    Mailbox: {
      list(opts: {
        filter: { id: { eq: string }; owner: { eq: string } };
        limit: number;
      }): Reply<Row[]>;
    };
  };
}

/** The caller's mailbox, or null when it is missing or someone else's. */
export async function ownedMailbox<Row>(
  client: OwnedLookup<Row>,
  owner: string,
  mailboxId: string,
): Promise<Row | null> {
  const found = await client.models.Mailbox.list({
    filter: { id: { eq: mailboxId }, owner: { eq: owner } },
    limit: 1,
  });
  if (found.errors?.length) throw new Error(found.errors.map((e) => e.message).join('; '));
  return found.data[0] ?? null;
}
