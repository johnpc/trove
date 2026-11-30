import { htmlToText, parseAddress, snippetOf } from './address';
import type { GmailMessage, GmailPart } from './gmailTypes';
import type { IncomingMessage } from './types';

export const header = (m: GmailMessage, name: string) =>
  m.payload?.headers?.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? '';

const decode = (b64: string) =>
  Buffer.from(b64.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');

/** Best text body: a text/plain part, else text from the HTML part. */
export function bodyOf(part: GmailPart | undefined): string {
  if (!part) return '';
  const flat: GmailPart[] = [];
  const walk = (p: GmailPart) => {
    flat.push(p);
    p.parts?.forEach(walk);
  };
  walk(part);
  const plain = flat.find((p) => p.mimeType === 'text/plain' && p.body?.data);
  if (plain?.body?.data) return decode(plain.body.data).trim();
  const html = flat.find((p) => p.mimeType === 'text/html' && p.body?.data);
  return html?.body?.data ? htmlToText(decode(html.body.data)) : '';
}

/** A Gmail API message → the provider-neutral shape. */
export function toIncoming(m: GmailMessage): IncomingMessage {
  const from = parseAddress(header(m, 'From'));
  const body = bodyOf(m.payload);
  return {
    externalId: m.id,
    fromName: from.name,
    fromAddress: from.address,
    subject: header(m, 'Subject') || '(no subject)',
    snippet: m.snippet?.trim() || snippetOf(body),
    body,
    receivedAt: new Date(Number(m.internalDate ?? Date.now())).toISOString(),
    read: !(m.labelIds ?? []).includes('UNREAD'),
    messageId: header(m, 'Message-ID') || null,
    threadId: m.threadId ?? null,
  };
}
