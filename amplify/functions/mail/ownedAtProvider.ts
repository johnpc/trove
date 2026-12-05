import type { AttachmentPlace } from './providerFetch';
import type { SecretRow } from './handlers';
import { ownedMailbox } from './ownedMailbox';

type Reply<T> = Promise<{ data: T; errors?: readonly { message: string }[] }>;
/** The reads this needs; the data client has them, tests fake them. */
export interface ProviderClient {
  models: {
    Message: {
      get(key: { id: string }): Reply<{
        id: string;
        mailboxId: string;
        externalId?: string | null;
        remoteArchived?: boolean | null;
        remoteFolder?: string | null;
        attachments?: string | null;
      } | null>;
    };
    Mailbox: {
      listMailboxByOwner(
        key: { owner: string },
        opts: { limit: number; nextToken?: string },
      ): Reply<{ id: string }[]>;
    };
    MailboxSecret: {
      listMailboxSecretByMailboxId(key: { mailboxId: string }): Reply<SecretRow[]>;
    };
  };
}

const NOT_FOUND = 'Message not found';

/** The caller's message (by an id the caller sent: checked against a mailbox
 * the caller owns, so no one reads another's mail by guessing an id), its
 * mailbox's credentials, and where the provider keeps it. A demo mailbox has
 * no credentials: `secret` is null and the caller stands in a sample. */
export async function ownedAtProvider(client: ProviderClient, owner: string, messageId: string) {
  const m = (await client.models.Message.get({ id: messageId })).data;
  if (!m || !(await ownedMailbox(client, owner, m.mailboxId))) throw new Error(NOT_FOUND);
  const secret =
    (await client.models.MailboxSecret.listMailboxSecretByMailboxId({ mailboxId: m.mailboxId }))
      .data[0] ?? null;
  if (secret && !m.externalId) throw new Error(NOT_FOUND);
  const place: AttachmentPlace = {
    externalId: m.externalId ?? '',
    remoteArchived: m.remoteArchived ?? false,
    remoteFolder: m.remoteFolder ?? null,
  };
  return { m, secret, place };
}
