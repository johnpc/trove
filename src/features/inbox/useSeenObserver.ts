import { useCallback, useEffect, useRef } from 'react';
import { SEEN_DWELL_MS } from '../../state/dwell';
import { createSeenObserver, type SeenObserver } from './seenObserver';
import { leftScreen, seenAccepts } from './seenSession';
import { onScreenPage, usePresence } from './usePresence';

/**
 * Returns a ref callback for inbox rows (each carrying `data-message-id`). When a
 * row is ≥60% visible (above the pill) — after the short reading-order wave, counted only
 * once the person has interacted — `onSeen(id)` fires once and the row is
 * released. No-op where IntersectionObserver is unavailable (jsdom).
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

  usePresence(
    useCallback(() => {
      seen.current?.arm();
      armedEarly.current = true;
    }, []),
    useCallback(() => onScreenPage(anyRow.current), []),
  );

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
      }
      seen.current.observer.observe(el);
    },
    [dwellMs],
  );
}
