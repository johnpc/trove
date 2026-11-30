import type { FolderRecord, MailboxRecord } from '../../lib/dataClient';
import type { UnreadCounts } from './unreadCounts';

export interface SidebarItem {
  kind: 'inbox' | 'archive' | 'mailbox' | 'folder' | 'you';
  label: string;
  to: string;
  testId: string;
  active: boolean;
  /** The current page lives under this item (a folder of this mailbox). Only
   * the compact rail paints it, where folders are not listed to light up. */
  within?: boolean;
  color?: string;
  /** Unread messages behind this link, when the inbox is known. */
  count?: number;
}

const isList = (pathname: string) =>
  pathname === '/' ||
  pathname === '/inbox' ||
  pathname.startsWith('/mail/') ||
  pathname === '/compose';

/** The sidebar's links and which one is current, from the route alone. A
 * mailbox link keeps the message list and narrows it (`?mailbox=`); "Inbox"
 * is current only with no mailbox chosen, so exactly one item lights up. */
/** The sidebar link for one folder: `/folder/<mailbox>/<id>`, lit while open. */
function folderItem(f: Pick<FolderRecord, 'mailboxId' | 'externalId' | 'name'>, pathname: string) {
  const to = `/folder/${f.mailboxId}/${encodeURIComponent(f.externalId)}`;
  return {
    kind: 'folder' as const,
    label: f.name,
    to,
    testId: `side-folder-${f.mailboxId}-${f.externalId}`,
    active: pathname === to,
  };
}

export function sidebarItems(
  mailboxes: Pick<MailboxRecord, 'id' | 'displayName' | 'color'>[],
  pathname: string,
  search: string,
  unread: UnreadCounts = { total: 0, byMailbox: {} },
  folders: Pick<FolderRecord, 'mailboxId' | 'externalId' | 'name'>[] = [],
): { main: SidebarItem[]; mailboxes: SidebarItem[]; end: SidebarItem[] } {
  const chosen = new URLSearchParams(search).get('mailbox');
  const onList = isList(pathname);
  const onArchive = pathname === '/archive';
  // A mailbox narrows whichever list is open; from anywhere else it opens the inbox.
  const listPath = onArchive ? '/archive' : '/inbox';
  return {
    main: [
      {
        kind: 'inbox',
        label: 'Inbox',
        to: '/inbox',
        testId: 'side-inbox',
        active: onList && !chosen,
        count: unread.total,
      },
      {
        kind: 'archive',
        label: 'Archive',
        to: '/archive',
        testId: 'side-archive',
        active: onArchive && !chosen,
      },
    ],
    // Each mailbox, then its folders right under it.
    mailboxes: mailboxes.flatMap((mb) => [
      {
        kind: 'mailbox' as const,
        label: mb.displayName,
        to: `${listPath}?mailbox=${mb.id}`,
        testId: `side-mailbox-${mb.id}`,
        // Lit while narrowed to it, and on its own page. A folder of this
        // mailbox lights the FOLDER; the mailbox only shows that it contains
        // it, and only on the rail, where no folder item exists to light.
        active: ((onList || onArchive) && chosen === mb.id) || pathname === `/mailboxes/${mb.id}`,
        within: pathname.startsWith(`/folder/${mb.id}/`),
        color: mb.color ?? undefined,
        count: unread.byMailbox[mb.id] ?? 0,
      },
      ...folders.filter((f) => f.mailboxId === mb.id).map((f) => folderItem(f, pathname)),
    ]),
    end: [
      {
        kind: 'you',
        label: 'You',
        to: '/settings',
        testId: 'side-you',
        // Not the mailbox pages: those light their own mailbox above.
        active: pathname.startsWith('/settings'),
      },
    ],
  };
}
