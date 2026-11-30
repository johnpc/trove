import { useCallback } from 'react';
import { useSearchParam } from './searchParam';

/** On wide screens the open message lives in the URL (`?m=<id>`) beside the
 * mailbox filter, so the list stays put and back/forward walk the selection. */
export function useSelectedMessage() {
  const { value, set, withValue } = useSearchParam('m');
  const clear = useCallback(() => set(null), [set]);
  return { selected: value, hrefFor: withValue, select: set, clear };
}
