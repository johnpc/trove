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
 * `emptyFor(query)` is the empty state: the search's own when one is on. */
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
    emptyFor: (query: string | null) =>
      query
        ? { title: 'Nothing matches', hint: `No mail here mentions “${query}”.` }
        : { title: copy.empty, hint: copy.hint },
  };
}
