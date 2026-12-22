import type { FolderRecord } from '../../lib/dataClient';
import type { InboxMessage } from './triage';
import type { InboxMode } from './useInbox';

/** The list a row is being shown in: the inbox, the archive, or one folder. */
export interface ListPlace {
  mode: InboxMode;
  folderId?: string;
}

/** Where a row lives, in a word, when that is NOT the list it is shown in —
 * a search brings mail in from the Archive, Sent and the folders, and a row
 * from elsewhere says so beside the sender. Null for the list's own rows. */
export function placeOf(
  m: InboxMessage,
  list: ListPlace,
  folders: readonly FolderRecord[] | undefined,
): string | null {
  if (m.archivedAt) return list.mode === 'archive' ? null : 'Archive';
  if (m.folder) {
    if (list.mode === 'folder' && list.folderId === m.folder) return null;
    const f = folders?.find((x) => x.mailboxId === m.mailboxId && x.externalId === m.folder);
    return f?.name ?? 'Folder';
  }
  return list.mode === 'inbox' ? null : 'Inbox';
}
