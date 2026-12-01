import { simpleParser } from 'mailparser';
import { htmlToText, keepHtml, previewOf } from './address';
import type { IncomingMessage } from './types';

type AddressObject = { text: string } | { text: string }[] | undefined;
/** mailparser gives one object per header line; a comma-joined text line is what we keep. */
const addressLine = (a: AddressObject): string | null => {
  const parts = (Array.isArray(a) ? a : a ? [a] : []).map((x) => x.text).filter(Boolean);
  return parts.length ? parts.join(', ') : null;
};

/** mailparser hands a structured header as a string (or an object we have no
 * use for); only the string form is a List-Unsubscribe line. */
const headerText = (v: ReturnType<Awaited<ReturnType<typeof simpleParser>>['headers']['get']>) =>
  typeof v === 'string' && v.trim() ? v.trim() : null;

/** A raw RFC 822 message → the provider-neutral shape. */
export async function parseRaw(
  uid: number,
  source: Buffer,
  flags: Set<string> | undefined,
): Promise<IncomingMessage> {
  const mail = await simpleParser(source);
  const from = mail.from?.value[0];
  const body =
    (mail.text ?? '').trim() || (typeof mail.html === 'string' ? htmlToText(mail.html) : '');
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
    bodyHtml: keepHtml(typeof mail.html === 'string' ? mail.html : null),
    references: Array.isArray(mail.references)
      ? mail.references.join(' ')
      : (mail.references ?? null),
    receivedAt: (mail.date ?? new Date()).toISOString(),
    read: Boolean(flags?.has('\\Seen')),
    to: addressLine(mail.to),
    cc: addressLine(mail.cc),
    unsubscribe: headerText(mail.headers.get('list-unsubscribe')),
    unsubscribePost: headerText(mail.headers.get('list-unsubscribe-post')),
  };
}
