import { simpleParser } from 'mailparser';
import { previewOf } from './address';
import { plainBody } from './plainText';
import { packHtml } from './storedHtml';
import { encodeAttachments, imapAttachments } from './attachments';
import type { IncomingMessage } from './types';

type AddressObject = { text: string } | { text: string }[] | undefined;
/** mailparser gives one object per header line; a comma-joined text line is what we keep. */
const addressLine = (a: AddressObject): string | null => {
  const parts = (Array.isArray(a) ? a : a ? [a] : []).map((x) => x.text).filter(Boolean);
  return parts.length ? parts.join(', ') : null;
};

/** A header as it arrived, from mailparser's raw lines (its parsed `headers`
 * map restructures the mailing-list ones): the name stripped, folds unfolded. */
const headerText = (
  lines: readonly { key: string; line: string }[],
  key: string,
): string | null => {
  const raw = lines.find((h) => h.key === key)?.line;
  const value = raw
    ?.replace(/^[^:]+:\s*/, '')
    .replace(/\r?\n\s+/g, ' ')
    .trim();
  return value || null;
};

/** A raw RFC 822 message → the provider-neutral shape. */
export async function parseRaw(
  uid: number,
  source: Buffer,
  flags: Set<string> | undefined,
): Promise<IncomingMessage> {
  const mail = await simpleParser(source);
  const from = mail.from?.value[0];
  const body = plainBody(mail.text, typeof mail.html === 'string' ? mail.html : null);
  const address = (from?.address ?? '').toLowerCase();
  return {
    externalId: mail.messageId ?? `uid:${uid}`,
    messageId: mail.messageId ?? null,
    threadId: null,
    fromName: from?.name || address.split('@')[0] || 'Unknown',
    fromAddress: address,
    subject: mail.subject || '(no subject)',
    snippet: previewOf(body, { subject: mail.subject, fromName: from?.name }),
    body,
    bodyHtml: packHtml(typeof mail.html === 'string' ? mail.html : null),
    references: Array.isArray(mail.references)
      ? mail.references.join(' ')
      : (mail.references ?? null),
    receivedAt: (mail.date ?? new Date()).toISOString(),
    read: Boolean(flags?.has('\\Seen')),
    to: addressLine(mail.to),
    cc: addressLine(mail.cc),
    unsubscribe: headerText(mail.headerLines, 'list-unsubscribe'),
    unsubscribePost: headerText(mail.headerLines, 'list-unsubscribe-post'),
    attachments: encodeAttachments(imapAttachments(mail.attachments)),
  };
}
