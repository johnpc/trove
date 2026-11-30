import { useCallback } from 'react';
import type { Location } from 'react-router-dom';

/** The list beside an open draft: the quoted row reads as selected, and a tap
 * on another row records the wish (`m`) while keeping the draft. The pane then
 * decides: an untouched draft gives way at once, a written one keeps the pane
 * until Cancel or Send — which land on the row that was asked for. */
export function useRowsWhileComposing(location: Location) {
  const { pathname, search } = location;
  const quoteId = new URLSearchParams(search).get('quote');
  const rowWhileComposing = useCallback(
    (id: string) => {
      const q = new URLSearchParams(search);
      q.set('m', id);
      return `${pathname}?${q.toString()}`;
    },
    [pathname, search],
  );
  return { quoteId, rowWhileComposing };
}
