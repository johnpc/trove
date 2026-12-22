/** Every mailbox of one owner, by the owner INDEX (see ownedMailbox.ts for
 * why a filtered list cannot do this). */
type Page<T> = Promise<{
  data: T[];
  nextToken?: string | null;
  errors?: readonly { message: string }[];
}>;

export interface OwnedPages<Row extends { id: string }> {
  models: {
    Mailbox: {
      listMailboxByOwner(
        key: { owner: string },
        opts: { limit: number; nextToken?: string },
      ): Page<Row>;
    };
  };
}

export async function ownedMailboxes<Row extends { id: string }>(
  client: OwnedPages<Row>,
  owner: string,
): Promise<Row[]> {
  const out: Row[] = [];
  let nextToken: string | undefined;
  do {
    const page = await client.models.Mailbox.listMailboxByOwner(
      { owner },
      { limit: 100, nextToken },
    );
    if (page.errors?.length) throw new Error(page.errors.map((e) => e.message).join('; '));
    out.push(...page.data);
    nextToken = page.nextToken ?? undefined;
  } while (nextToken);
  return out;
}
