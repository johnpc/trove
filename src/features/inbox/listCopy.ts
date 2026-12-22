import { useFolders } from './folderApi';
import { useFolderRoute } from './folderRoute';
import type { InboxMode } from './useInbox';

const COPY = {
  inbox: { title: 'Inbox', empty: 'Inbox clear', hint: 'Nothing left to read. Nice.' },
  archive: {
    title: 'Archive',
    empty: 'Nothing archived',
    hint: 'Swept messages land here. Restore brings one back.',
  },
  folder: {
    title: 'Folder',
    empty: 'Nothing filed here',
    hint: 'Move a message here from its page, or with the Move action.',
  },
} as const;

/** Title and empty-state copy for the list on screen; a folder is named by itself.
 * `emptyFor(query, searching)` is the empty state: the search's own when one is
 * on — and while the mail server is still being asked, it says so rather than
 * "nothing" a second before the answer. */
export function useListCopy(mode: InboxMode) {
  const route = useFolderRoute();
  const folders = useFolders();
  const folderName = folders.data?.find(
    (f) => f.mailboxId === route.mailboxId && f.externalId === route.folderId,
  )?.name;
  const copy = COPY[mode];
  return {
    ...copy,
    title: mode === 'folder' ? (folderName ?? 'Folder') : copy.title,
    emptyFor: (query: string | null, searching = false) =>
      query
        ? searching
          ? { title: 'Searching…', hint: 'Asking your mail server as well.' }
          : {
              title: 'Nothing matches',
              hint: `No mail mentions “${query}” — here or at your mail server.`,
            }
        : { title: copy.empty, hint: copy.hint },
  };
}
