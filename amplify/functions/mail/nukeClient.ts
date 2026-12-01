/** The slice of the data client the nuke needs; tests fake it. */
type Reply<T> = Promise<{ data: T; errors?: readonly { message: string }[] }>;
type Page<T> = Promise<{
  data: T[];
  nextToken?: string | null;
  errors?: readonly { message: string }[];
}>;
type RawRow = {
  id: string;
  externalId?: string | null;
  receivedAt: string;
  archivedAt?: string | null;
  kept?: boolean | null;
  folder?: string | null;
};

/** The slice of the data client the nuke needs; tests fake it. */
export interface NukeClient {
  models: {
    Mailbox: {
      listMailboxByOwner(
        key: { owner: string },
        opts: { limit: number; nextToken?: string },
      ): Page<{ id: string }>;
    };
    Message: {
      listMessageByMailboxId(
        key: { mailboxId: string },
        opts: { limit: number; nextToken?: string },
      ): Page<RawRow>;
      update(input: {
        id: string;
        archivedAt: string;
        remoteArchived?: boolean;
      }): Reply<object | null>;
    };
  };
}
