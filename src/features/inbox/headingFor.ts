import type { InboxMode } from './useInbox';

/** What the title says: for the inbox the mailbox, or "All Inboxes" when every
 * mailbox is in the list — at EVERY width, so the list has one name on a phone
 * and on a laptop (it was "Inbox" beside the sidebar, "All Inboxes" on a
 * phone: the same list, two names). A folder is always named by itself. */
export function headingFor(mode: InboxMode, chosen: string | undefined, title: string): string {
  if (mode === 'folder') return title;
  if (mode === 'inbox') return chosen ?? 'All Inboxes';
  return chosen ?? title;
}
