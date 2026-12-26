/** How a message reads to a tool: one line per row, a body as text. */
import { htmlToText } from '../amplify/functions/mail/plainText';
import type { Folder, Mailbox, Row } from './api';

export interface Names {
  mailboxes: Mailbox[];
  folders: Folder[];
}

/** Where a row lives, in a word: Inbox, Archive, or its folder's name. */
export function placeOf(r: Row, names: Names): string {
  if (r.archivedAt) return 'Archive';
  if (!r.folder) return 'Inbox';
  const f = names.folders.find((x) => x.mailboxId === r.mailboxId && x.externalId === r.folder);
  return f?.name ?? r.folder;
}

const mailboxName = (r: Row, names: Names) =>
  names.mailboxes.find((m) => m.id === r.mailboxId)?.address ?? r.mailboxId;

/** One row as a line: id, when, where, who, subject, and its marks. */
export function rowLine(r: Row, names: Names): string {
  const marks = [r.read ? '' : 'unread', r.kept ? 'kept' : ''].filter(Boolean).join(', ');
  const who =
    r.fromName && r.fromName !== r.fromAddress ? `${r.fromName} <${r.fromAddress}>` : r.fromAddress;
  return `${r.id} | ${r.receivedAt.slice(0, 16)} | ${mailboxName(r, names)} | ${placeOf(r, names)} | ${who} | ${r.subject}${marks ? ` [${marks}]` : ''}`;
}

export const rowLines = (list: Row[], names: Names): string =>
  list.length ? list.map((r) => rowLine(r, names)).join('\n') : '(none)';

/** The body as text (the sender's text part, else the HTML flattened), and
 * every link in it, so a reader can follow one without the HTML. */
export function bodyText(body: string | null | undefined, html: string | null | undefined) {
  const text = (body && body.trim()) || (html ? htmlToText(html) : '');
  const links = [...new Set((html ?? body ?? '').match(/https?:\/\/[^\s"'<>)]+/g) ?? [])];
  return { text, links };
}

/** The files on a row, by name and size, from its attachments JSON. */
export function attachmentNames(json: string | null): string[] {
  try {
    const files = JSON.parse(json ?? '[]') as { name: string; size?: number }[];
    return files.map((f) => (f.size ? `${f.name} (${Math.round(f.size / 1024)} KB)` : f.name));
  } catch {
    return [];
  }
}
