import { useCallback, useRef } from 'react';

/** A row's swipe, closed again once its action ran: whether the action was a
 * tap on a revealed button or a full swipe past the end, the row slides shut
 * showing its new state (kept, read) — or leaves the list (archived). Returns
 * the ref for the IonItemSliding (passed on to `observe`, the seen observer)
 * and `closing(fn)`, which runs an action and closes the row. */
export function useClosingRow(observe: (el: HTMLElement | null) => void) {
  const sliding = useRef<HTMLIonItemSlidingElement | null>(null);
  const ref = useCallback(
    (el: HTMLIonItemSlidingElement | null) => {
      sliding.current = el;
      observe(el);
    },
    [observe],
  );
  const closing = useCallback(
    (action: () => void) => () => {
      action();
      void sliding.current?.close();
    },
    [],
  );
  return { ref, closing };
}

/** The row's verbs, each bound to its id and closing the row after: what the
 * swipe actions and the hover buttons call. */
export interface RowVerbs {
  onToggleKept: (id: string) => void;
  onArchive: (id: string) => void;
  /** Mark read / unread from the row's own swipe. */
  onToggleRead: (id: string) => void;
  /** Archive view only: bring the row back to the inbox. */
  onRestore?: (id: string) => void;
}
export const closingVerbs = (
  closing: (action: () => void) => () => void,
  id: string,
  on: RowVerbs,
) => ({
  onToggleKept: closing(() => on.onToggleKept(id)),
  onArchive: closing(() => on.onArchive(id)),
  onToggleRead: closing(() => on.onToggleRead(id)),
  onRestore: closing(() => on.onRestore?.(id)),
});
