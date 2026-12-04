import { useCallback, useEffect, useRef } from 'react';
import { SEEN_DWELL_MS } from '../../state/dwell';
import { createSeenObserver, type SeenObserver } from './seenObserver';
import { leftScreen, seenAccepts } from './seenSession';
import { useLooking } from './useLooking';

/**
 * Returns a ref callback for inbox rows (each carrying `data-message-id`). When a
 * row is ≥60% visible (above the pill) — after the short reading-order wave —
 * `onSeen(id)` fires once and the row is released. Rows count from the moment
 * their list is the screen in front with the app in the foreground: what is on
 * screen at launch is read, without a scroll first. A list Ionic keeps mounted
 * behind another page waits until it comes in front (or is touched there).
 * No-op where IntersectionObserver is unavailable (jsdom).
 */
export function useSeenObserver(onSeen: (id: string) => void, dwellMs = SEEN_DWELL_MS) {
  const onSeenRef = useRef(onSeen);
  const seen = useRef<SeenObserver | null>(null);
  /** Present before any row was observed: arm the observer when it is made. */
  const armedEarly = useRef(false);
  /** A row of this list, so presence can ask whether its page is in front. */
  const anyRow = useRef<HTMLElement | null>(null);

  useEffect(() => {
    onSeenRef.current = onSeen;
  }, [onSeen]);

  const arm = useCallback(() => {
    seen.current?.arm();
    armedEarly.current = true;
  }, []);
  const rowNow = useCallback(() => anyRow.current, []);
  const armIfInFront = useLooking(rowNow, arm);

  useEffect(
    () => () => {
      seen.current?.dispose();
      seen.current = null;
    },
    [],
  );

  return useCallback(
    (el: HTMLElement | null) => {
      if (!el || typeof IntersectionObserver === 'undefined') return;
      anyRow.current = el;
      if (!seen.current) {
        seen.current = createSeenObserver(
          (id) => {
            if (!seenAccepts(id)) return false;
            onSeenRef.current(id);
            return true;
          },
          dwellMs,
          leftScreen,
        );
        if (armedEarly.current) seen.current.arm();
        // The first row is in: once it has painted, ask whether its list is in front.
        requestAnimationFrame(armIfInFront);
      }
      seen.current.observer.observe(el);
    },
    [dwellMs, armIfInFront],
  );
}
