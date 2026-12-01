import { decodeAttachments, type Attachment } from './attachments';
import type { AttachmentPlace } from './attachmentBytes';
import type { SecretRow } from './handlers';
import { ownedMailbox } from './ownedMailbox';

type Reply<T> = Promise<{ data: T; errors?: readonly { message: string }[] }>;
/** The reads this needs; the data client has them, tests fake them. */
export interface AttachmentClient {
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
export interface AttachmentDeps {
  /** The bytes from the provider. */
  bytes(secret: SecretRow, place: AttachmentPlace, part: string): Promise<Buffer>;
  /** Park them and hand back a link; the key is unique per reader + file. */
  park(key: string, file: Attachment, bytes: Buffer): Promise<string>;
  /** Demo mailboxes have no provider: a sample file stands in. */
  sample(file: Attachment): Promise<string>;
}

const NOT_FOUND = 'Message not found';

/** attachmentUrl(messageId, part): the caller's message, the attachment named,
 * its bytes fetched and parked, and a link to them. */
export async function attachmentUrl(
  client: AttachmentClient,
  owner: string,
  args: { messageId: string; part: string },
  deps: AttachmentDeps,
): Promise<string> {
  const m = (await client.models.Message.get({ id: args.messageId })).data;
  if (!m || !(await ownedMailbox(client, owner, m.mailboxId))) throw new Error(NOT_FOUND);
  const file = decodeAttachments(m.attachments).find((a) => a.part === args.part);
  if (!file) throw new Error('That attachment is not on this message.');
  const secret = (
    await client.models.MailboxSecret.listMailboxSecretByMailboxId({ mailboxId: m.mailboxId })
  ).data[0];
  if (!secret) return deps.sample(file);
  if (!m.externalId) throw new Error(NOT_FOUND);
  const place = {
    externalId: m.externalId,
    remoteArchived: m.remoteArchived ?? false,
    remoteFolder: m.remoteFolder ?? null,
  };
  const bytes = await deps.bytes(secret, place, args.part);
  const safeName = file.name.replace(/[^\w.-]+/g, '_');
  return deps.park(`attachments/${owner}/${m.id}/${args.part}/${safeName}`, file, bytes);
}
