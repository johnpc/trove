import { decodeAttachments, type Attachment } from './attachments';
import type { AttachmentPlace } from './providerFetch';
import type { SecretRow } from './handlers';
import { ownedAtProvider, type ProviderClient } from './ownedAtProvider';

/** The reads this needs (see ownedAtProvider). */
export type AttachmentClient = ProviderClient;
export interface AttachmentDeps {
  /** The bytes from the provider. */
  bytes(secret: SecretRow, place: AttachmentPlace, part: string): Promise<Buffer>;
  /** Park them and hand back a link; the key is unique per reader + file. */
  park(key: string, file: Attachment, bytes: Buffer): Promise<string>;
  /** Demo mailboxes have no provider: a sample file stands in. */
  sample(file: Attachment): Promise<string>;
}

/** attachmentUrl(messageId, part): the caller's message, the attachment named,
 * its bytes fetched and parked, and a link to them. */
export async function attachmentUrl(
  client: AttachmentClient,
  owner: string,
  args: { messageId: string; part: string },
  deps: AttachmentDeps,
): Promise<string> {
  const { m, secret, place } = await ownedAtProvider(client, owner, args.messageId);
  const file = decodeAttachments(m.attachments).find((a) => a.part === args.part);
  if (!file) throw new Error('That attachment is not on this message.');
  if (!secret) return deps.sample(file);
  const bytes = await deps.bytes(secret, place, args.part);
  const safeName = file.name.replace(/[^\w.-]+/g, '_');
  return deps.park(`attachments/${owner}/${m.id}/${args.part}/${safeName}`, file, bytes);
}
