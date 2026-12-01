/** The files that came with a message, as the Message row carries them: a
 * JSON text of {name, size, mime, part} — small enough for every list read,
 * and the client parses it once. `part` is what fetches the bytes later:
 * Gmail's attachmentId, or the attachment's index in the parsed IMAP message. */
import type { GmailPart } from './gmailTypes';

export interface Attachment {
  name: string;
  size: number;
  mime: string;
  part: string;
}

/** JSON text for the row — "[]" when there is nothing to list. Always a
 * string: null on a row means "never looked", which the backfill fills in. */
export const encodeAttachments = (list: Attachment[]): string => JSON.stringify(list);

/** The row's text back into a list; anything malformed reads as none. */
export function decodeAttachments(text: string | null | undefined): Attachment[] {
  if (!text) return [];
  try {
    const parsed = JSON.parse(text) as Partial<Attachment>[] | null;
    return Array.isArray(parsed) ? parsed.filter(isAttachment) : [];
  } catch {
    return [];
  }
}

const isAttachment = (v: Partial<Attachment> | null): v is Attachment =>
  typeof v === 'object' &&
  v !== null &&
  typeof v.name === 'string' &&
  typeof v.size === 'number' &&
  typeof v.mime === 'string' &&
  typeof v.part === 'string';

/** Every file part of a Gmail message's MIME tree, depth first. */
export function gmailAttachments(payload: GmailPart | undefined): Attachment[] {
  const out: Attachment[] = [];
  const walk = (p: GmailPart) => {
    if (p.filename && p.body?.attachmentId)
      out.push({
        name: p.filename,
        size: p.body.size ?? 0,
        mime: p.mimeType ?? 'application/octet-stream',
        part: p.body.attachmentId,
      });
    p.parts?.forEach(walk);
  };
  if (payload) walk(payload);
  return out;
}

/** What mailparser hands over for a parsed IMAP message. */
export interface ParsedAttachment {
  filename?: string;
  contentType: string;
  size: number;
}

/** The parsed attachments by index — the index is how the bytes are found again. */
export const imapAttachments = (list: readonly ParsedAttachment[]): Attachment[] =>
  list.map((a, i) => ({
    name: a.filename || `attachment-${i + 1}`,
    size: a.size,
    mime: a.contentType || 'application/octet-stream',
    part: String(i),
  }));
