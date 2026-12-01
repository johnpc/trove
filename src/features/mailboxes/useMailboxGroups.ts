import { useLocation } from 'react-router-dom';
import { useFolders } from '../inbox/folderApi';
import { useInboxMessages } from '../inbox/inboxApi';
import { sidebarItems, type SidebarItem } from '../shell/sidebarItems';
import { unreadCounts } from '../shell/unreadCounts';
import { useMailboxes } from '../settings/mailboxApi';

/** What the Mailboxes screen lists: the sidebar's own items (so the two agree),
 * the mailboxes among them, and each mailbox's folders. */
export function useMailboxGroups() {
  const { pathname, search } = useLocation();
  const mailboxes = useMailboxes();
  const inbox = useInboxMessages();
  const folders = useFolders();
  const groups = sidebarItems(
    mailboxes.data ?? [],
    pathname,
    search,
    unreadCounts(inbox.data ?? []),
    folders.data ?? [],
  );
  const boxes = groups.mailboxes.filter((i) => i.kind === 'mailbox');
  const foldersOf = (mb: SidebarItem) => {
    const id = mb.testId.replace('side-mailbox-', '');
    return groups.mailboxes.filter((i) => i.kind === 'folder' && i.testId.includes(`-${id}-`));
  };
  return { allCount: groups.main[0].count, boxes, foldersOf };
}
