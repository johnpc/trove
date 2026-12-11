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
