import type { AttachmentPlace } from './providerFetch';
import type { SecretRow } from './handlers';
import { ownedAtProvider, type ProviderClient } from './ownedAtProvider';

export interface HtmlDeps {
  /** The message's HTML, read again from the provider. */
  html(secret: SecretRow, place: AttachmentPlace): Promise<string>;
  /** Park it (a day, like attachments) and hand back a link good for an hour. */
  park(key: string, html: string): Promise<string>;
}

/** messageHtmlUrl(messageId): a message whose HTML was too large for its body
 * row (Informed Delivery's inline scans), fetched from the provider for the
 * caller who owns it, parked, and linked. A demo mailbox has none: null, and
 * the reader keeps the text. */
export async function htmlUrl(
  client: ProviderClient,
  owner: string,
  args: { messageId: string },
  deps: HtmlDeps,
): Promise<string | null> {
  const { m, secret, place } = await ownedAtProvider(client, owner, args.messageId);
  if (!secret) return null;
  const html = await deps.html(secret, place);
  if (!html) return null;
  return deps.park(`attachments/${owner}/${m.id}/html/body.txt`, html);
}
