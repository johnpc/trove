import type { InboxMode } from './useInbox';

/** Which mailbox a search asks the server about: the one picked by the chip,
 * the folder's own mailbox in a folder, else every mailbox (null). */
export const searchScope = (
  mode: InboxMode,
  selected: string | null,
  folderMailboxId: string,
): string | null => (mode === 'folder' ? folderMailboxId || null : selected);

/** A server search starts at two characters: one letter is every message. */
export const worthAsking = (query: string | null): boolean => (query ?? '').trim().length >= 2;
