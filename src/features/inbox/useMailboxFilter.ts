import { useSearchParam } from './searchParam';

/** The chosen mailbox lives in the URL (`?mailbox=<id>`), so it survives
 * back/forward and is shareable; null = every mailbox. */
export function useMailboxFilter() {
  const { value, set } = useSearchParam('mailbox');
  return { selected: value, select: set };
}
