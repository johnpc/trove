import type { ImapSession } from './imapSession';
import type { Folder } from './types';

export const SENT_FOLDERS = ['Sent Messages', 'Sent', 'Sent Items', '[Gmail]/Sent Mail'];
export const ARCHIVE_FOLDERS = ['Archive', 'Archived', 'All Mail', '[Gmail]/All Mail'];

/** Folders the server runs, not places the user files mail. */
const SYSTEM_FOLDERS = new Set([
  'INBOX',
  ...SENT_FOLDERS,
  ...ARCHIVE_FOLDERS,
  'Drafts',
  'Junk',
  'Spam',
  'Trash',
  'Deleted Messages',
  'Notes',
]);

/** The user's own folders — anything the server does not flag or name as
 * special — with Sent first, as a folder of its own: what you wrote is mail
 * you expect to find. */
export async function foldersOnce(client: ImapSession): Promise<Folder[]> {
  const all = await client.list();
  const sent = all.find((f) => f.specialUse === '\\Sent' || SENT_FOLDERS.includes(f.path));
  const own = all
    .filter((f) => !f.specialUse && !SYSTEM_FOLDERS.has(f.path) && !f.path.startsWith('[Gmail]'))
    .map((f) => ({ id: f.path, name: f.name ?? f.path.split(/[/.]/).pop() ?? f.path }));
  return sent ? [{ id: sent.path, name: 'Sent', role: 'sent' }, ...own] : own;
}

/** \\Seen for every INBOX message, keyed the way we key messages (Message-ID). */
/** How far back the read-state pull looks: Trove holds the recent inbox, not
 * a 50k-message archive, and the envelopes come back with the flags. */
const READ_WINDOW = 500;

export async function inboxReadOnce(client: ImapSession): Promise<Map<string, boolean>> {
  const box = await client.mailboxOpen('INBOX');
  if (box.exists === 0) return new Map();
  const range = `${Math.max(1, box.exists - READ_WINDOW + 1)}:*`;
  const fetched = await client.fetchAll(range, { uid: true, flags: true, envelope: true });
  return new Map(
    fetched.map((f) => [f.envelope?.messageId ?? `uid:${f.uid}`, Boolean(f.flags?.has('\\Seen'))]),
  );
}
