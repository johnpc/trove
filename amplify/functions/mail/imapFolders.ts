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

/** The user's own folders: anything the server does not flag or name as special. */
export async function foldersOnce(client: ImapSession): Promise<Folder[]> {
  return (await client.list())
    .filter((f) => !f.specialUse && !SYSTEM_FOLDERS.has(f.path) && !f.path.startsWith('[Gmail]'))
    .map((f) => ({ id: f.path, name: f.name ?? f.path.split(/[/.]/).pop() ?? f.path }));
}
