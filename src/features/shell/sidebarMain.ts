import type { FolderRecord } from '../../lib/dataClient';
import type { SidebarItem } from './sidebarItems';

/** The sidebar link for one folder: `/folder/<mailbox>/<id>`, lit while open. */
export function folderItem(
  f: Pick<FolderRecord, 'mailboxId' | 'externalId' | 'name'>,
  pathname: string,
) {
  const to = `/folder/${f.mailboxId}/${encodeURIComponent(f.externalId)}`;
  return {
    kind: 'folder' as const,
    label: f.name,
    to,
    testId: `side-folder-${f.mailboxId}-${f.externalId}`,
    active: pathname === to,
  };
}

/** The lists every account shares: the Inbox (current only with no mailbox
 * chosen, so exactly one item lights), the Archive, and Drafts with its count. */
export function mainItems(a: {
  onList: boolean;
  onArchive: boolean;
  chosen: string | null;
  pathname: string;
  unread: number;
  drafts: number;
}): SidebarItem[] {
  return [
    {
      kind: 'inbox',
      label: 'All Inboxes',
      to: '/inbox',
      testId: 'side-inbox',
      active: a.onList && !a.chosen,
      count: a.unread,
    },
    {
      kind: 'archive',
      label: 'Archive',
      to: '/archive',
      testId: 'side-archive',
      active: a.onArchive && !a.chosen,
    },
    {
      kind: 'drafts',
      label: 'Drafts',
      to: '/drafts',
      testId: 'side-drafts',
      active: a.pathname === '/drafts',
      count: a.drafts,
    },
  ];
}
