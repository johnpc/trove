import { parseAddress, previewOf } from './address';
import { packHtml } from './storedHtml';
import { isPlaceholderText } from './placeholder';
import { decodeEntities, plainBody } from './plainText';
import { encodeAttachments, gmailAttachments } from './attachments';
import type { GmailMessage, GmailPart } from './gmailTypes';
import type { IncomingMessage } from './types';

export const header = (m: GmailMessage, name: string) =>
  m.payload?.headers?.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? '';

const decode = (b64: string) =>
  Buffer.from(b64.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');

/** Every part of a (possibly nested) MIME tree, depth first. */
function flatten(part: GmailPart | undefined): GmailPart[] {
  if (!part) return [];
  const flat: GmailPart[] = [];
  const walk = (p: GmailPart) => {
    flat.push(p);
    p.parts?.forEach(walk);
  };
  walk(part);
  return flat;
}

const partData = (flat: GmailPart[], mimeType: string) => {
  const found = flat.find((p) => p.mimeType === mimeType && p.body?.data);
  return found?.body?.data ? decode(found.body.data) : null;
};

/** Best text body: a text/plain part, else text from the HTML part. */
export function bodyOf(part: GmailPart | undefined): string {
  const flat = flatten(part);
  return plainBody(partData(flat, 'text/plain'), partData(flat, 'text/html'));
}

/** The sender's HTML part as written, for the rich reading view. */
export const htmlOf = (part: GmailPart | undefined): string | null =>
  partData(flatten(part), 'text/html');

/** Gmail's own snippet arrives HTML-escaped (`I&#39;m`) and echoes a
 * placeholder plain part; either way the body's preview is the fallback. */
const gmailSnippet = (raw: string | undefined, about: { subject: string; fromName?: string }) => {
  const s = decodeEntities(raw ?? '').trim();
  // Gmail's snippet is the body's opening, so it leads with the subject as often
  // as the body does (Amazon: "Delivered 1 item: Appliances"); peel it the same way.
  return isPlaceholderText(s) ? '' : previewOf(s, about);
};

/** A Gmail API message → the provider-neutral shape. */
export function toIncoming(m: GmailMessage): IncomingMessage {
  const from = parseAddress(header(m, 'From'));
  const body = bodyOf(m.payload);
  const subject = header(m, 'Subject') || '(no subject)';
  return {
    externalId: m.id,
    fromName: from.name,
    fromAddress: from.address,
    subject,
    snippet:
      gmailSnippet(m.snippet, { subject, fromName: from.name ?? undefined }) ||
      previewOf(body, { subject, fromName: from.name ?? undefined }),
    body,
    bodyHtml: packHtml(htmlOf(m.payload)),
    receivedAt: new Date(Number(m.internalDate ?? Date.now())).toISOString(),
    read: !(m.labelIds ?? []).includes('UNREAD'),
    to: header(m, 'To') || null,
    cc: header(m, 'Cc') || null,
    messageId: header(m, 'Message-ID') || null,
    threadId: m.threadId ?? null,
    references: header(m, 'References') || null,
    unsubscribe: header(m, 'List-Unsubscribe') || null,
    unsubscribePost: header(m, 'List-Unsubscribe-Post') || null,
    attachments: encodeAttachments(gmailAttachments(m.payload)),
  };
}
