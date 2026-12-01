import { encodeAttachments, gmailAttachments } from './attachments';
import type { Call } from './gmail';
import type { GmailMessage } from './gmailTypes';
import type { AttachmentLookup } from './types';

/** The files on messages pulled before attachments were kept: one structure
 * read each (`fields=payload` — no bodies). A message Gmail no longer has
 * (404) has none. */
export async function attachmentsOnce(
  call: Call,
  rows: readonly AttachmentLookup[],
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (const { externalId } of rows) {
    try {
      const m = await call<GmailMessage>(`/messages/${externalId}?format=full&fields=payload`);
      out.set(externalId, encodeAttachments(gmailAttachments(m.payload)));
    } catch (e) {
      if (!(e instanceof Error && e.message.startsWith('Gmail 404'))) throw e;
      out.set(externalId, '[]');
    }
  }
  return out;
}
