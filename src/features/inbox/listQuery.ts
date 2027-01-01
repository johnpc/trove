import { useArchivedMessages } from './archiveApi';
import { useFolderMessages } from './folderApi';
import { useFolderRoute } from './folderRoute';
import { useInboxMessages } from './inboxApi';

export type InboxMode = 'inbox' | 'archive' | 'folder';

/** The list behind the screen: the inbox, what the sweep took, or the folder
 * on the route. The other two queries stay disabled, not unmounted, so
 * switching modes keeps their cache warm. */
export function useListQuery(mode: InboxMode) {
  const live = useInboxMessages();
  const archived = useArchivedMessages(mode === 'archive');
  const route = useFolderRoute();
  const filed = useFolderMessages(route.mailboxId, route.folderId, mode === 'folder');
  return mode === 'archive' ? archived : mode === 'folder' ? filed : live;
}
