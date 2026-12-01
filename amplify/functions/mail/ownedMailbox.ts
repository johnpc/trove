/** A function reads Mailbox rows with IAM, and the `owner` field is readable by
 * the owner alone — so `get(...).data.owner` is always empty for a function,
 * and comparing it to the caller said "Mailbox not found" to every caller (seen
 * live: the clean-up and Send both failed that way). A filtered `list` is no
 * better: it is a table scan, and DynamoDB applies the limit before the
 * filter. The `owner` INDEX is queried by key, so it answers exactly. */
type Page<T> = Promise<{
  data: T[];
  nextToken?: string | null;
  errors?: readonly { message: string }[];
}>;

export interface OwnedLookup<Row extends { id: string }> {
  models: {
    Mailbox: {
      listMailboxByOwner(
        key: { owner: string },
        opts: { limit: number; nextToken?: string },
      ): Page<Row>;
    };
  };
}

const PAGE = { limit: 100 } as const;

/** The caller's mailbox, or null when it is missing or someone else's. */
export async function ownedMailbox<Row extends { id: string }>(
  client: OwnedLookup<Row>,
  owner: string,
  mailboxId: string,
): Promise<Row | null> {
  let nextToken: string | undefined;
  do {
    const page = await client.models.Mailbox.listMailboxByOwner({ owner }, { ...PAGE, nextToken });
    if (page.errors?.length) throw new Error(page.errors.map((e) => e.message).join('; '));
    const hit = page.data.find((m) => m.id === mailboxId);
    if (hit) return hit;
    nextToken = page.nextToken ?? undefined;
  } while (nextToken);
  return null;
}
