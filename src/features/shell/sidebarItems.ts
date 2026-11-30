import type { MailboxRecord } from '../../lib/dataClient';

export interface SidebarItem {
  kind: 'inbox' | 'archive' | 'mailbox' | 'you';
  label: string;
  to: string;
  testId: string;
  active: boolean;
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
export interface UnreadCounts {
  total: number;
  byMailbox: Record<string, number>;
}

export function sidebarItems(
  mailboxes: Pick<MailboxRecord, 'id' | 'displayName' | 'color'>[],
  pathname: string,
  search: string,
  unread: UnreadCounts = { total: 0, byMailbox: {} },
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
    mailboxes: mailboxes.map((mb) => ({
      kind: 'mailbox',
      label: mb.displayName,
      to: `${listPath}?mailbox=${mb.id}`,
      testId: `side-mailbox-${mb.id}`,
      active: (onList || onArchive) && chosen === mb.id,
      color: mb.color ?? undefined,
      count: unread.byMailbox[mb.id] ?? 0,
    })),
    end: [
      {
        kind: 'you',
        label: 'You',
        to: '/settings',
        testId: 'side-you',
        active: pathname.startsWith('/settings') || pathname.startsWith('/mailboxes'),
      },
    ],
  };
}

/** Unread per mailbox from the inbox list (what the cyan bar marks). */
export function unreadCounts(list: { mailboxId: string; read?: boolean | null }[]): UnreadCounts {
  const byMailbox: Record<string, number> = {};
  let total = 0;
  for (const m of list) {
    if (m.read) continue;
    total += 1;
    byMailbox[m.mailboxId] = (byMailbox[m.mailboxId] ?? 0) + 1;
  }
  return { total, byMailbox };
}
