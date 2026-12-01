import type { InboxMode } from './useInbox';

/** What the title says: on a phone's inbox the mailbox ("All Inboxes" when every
 * mailbox is in the list), beside a sidebar the chosen mailbox or the list's name;
 * a folder is always named by itself. */
export function headingFor(
  mode: InboxMode,
  rail: boolean,
  chosen: string | undefined,
  title: string,
): string {
  if (mode === 'folder') return title;
  if (mode === 'inbox' && !rail) return chosen ?? 'All Inboxes';
  return chosen ?? title;
}
