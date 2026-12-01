import {
  documentOutline,
  documentTextOutline,
  imageOutline,
  musicalNotesOutline,
  videocamOutline,
} from 'ionicons/icons';
import { decodeAttachments, type Attachment } from '../../../amplify/functions/mail/attachments';
import type { InboxMessage } from '../inbox/triage';

export type { Attachment } from '../../../amplify/functions/mail/attachments';

/** The files on a message, from the row's JSON text. */
export const attachmentsOf = (m: Pick<InboxMessage, 'attachments'>): Attachment[] =>
  decodeAttachments(m.attachments);

/** "2.3 MB", "412 KB", "96 bytes" — Mail's sizes, one decimal above a megabyte. */
export function formatBytes(n: number): string {
  if (n < 1024) return `${n} bytes`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/** How many images a message previews. Each one costs a Lambda call and an S3
 * put, so a photo dump shows its first few and names the rest. */
const PREVIEW_LIMIT = 4;

/** Whether this file is worth showing rather than naming, and early enough in
 * the list to be worth the fetch. */
export const previewable = (file: Attachment, index: number) =>
  file.mime.startsWith('image/') && index < PREVIEW_LIMIT;

/** The glyph for a file's kind. */
export function iconFor(mime: string): string {
  if (mime.startsWith('image/')) return imageOutline;
  if (mime.startsWith('video/')) return videocamOutline;
  if (mime.startsWith('audio/')) return musicalNotesOutline;
  if (mime === 'application/pdf' || mime.startsWith('text/')) return documentTextOutline;
  return documentOutline;
}
