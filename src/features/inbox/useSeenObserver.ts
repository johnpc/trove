import { useCallback, useEffect, useRef } from 'react';
import {
  dwellTransition,
  initialDwell,
  SEEN_DWELL_MS,
  type DwellEvent,
  type DwellState,
} from '../../state/dwell';

const VISIBLE_RATIO = 0.6;

/** Per-row bookkeeping: where it is in the dwell machine, and its pending timer. */
interface Tracked {
  state: DwellState;
  timer?: ReturnType<typeof setTimeout>;
}

/** Build the observer. Each visibility change is an event into the row's dwell
 * machine; entering `dwelling` arms a timer whose TIMEOUT may land on `seen`. */
export function createSeenObserver(
  onSeen: (id: string) => void,
  dwellMs: number,
  rows: Map<Element, Tracked>,
): IntersectionObserver {
  const step = (el: Element, event: DwellEvent, obs: IntersectionObserver) => {
    const row = rows.get(el) ?? { state: initialDwell };
    const next = dwellTransition(row.state, event);
    clearTimeout(row.timer);
    const tracked: Tracked = { state: next };
    if (next.status === 'dwelling') {
      tracked.timer = setTimeout(() => step(el, { type: 'TIMEOUT' }, obs), dwellMs);
    }
    rows.set(el, tracked);
    if (next.status === 'seen' && row.state.status !== 'seen') {
      obs.unobserve(el);
      const id = (el as HTMLElement).dataset.messageId;
      if (id) onSeen(id);
    }
  };
  return new IntersectionObserver(
    (entries, obs) => {
      for (const e of entries) step(e.target, { type: e.isIntersecting ? 'ENTER' : 'LEAVE' }, obs);
    },
    { threshold: VISIBLE_RATIO },
  );
}

/**
 * Returns a ref callback for inbox rows (each carrying `data-message-id`). When a
 * row has been ≥60% visible for the dwell time, `onSeen(id)` fires once and the
 * row is released. No-op where IntersectionObserver is unavailable (jsdom).
 */
export function useSeenObserver(onSeen: (id: string) => void, dwellMs = SEEN_DWELL_MS) {
  const onSeenRef = useRef(onSeen);
  const rows = useRef(new Map<Element, Tracked>());
  const observer = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    onSeenRef.current = onSeen;
  }, [onSeen]);

  useEffect(() => {
    const tracked = rows.current;
    return () => {
      observer.current?.disconnect();
      observer.current = null;
      for (const t of tracked.values()) clearTimeout(t.timer);
      tracked.clear();
    };
  }, []);

  return useCallback(
    (el: HTMLElement | null) => {
      if (!el || typeof IntersectionObserver === 'undefined') return;
      observer.current ??= createSeenObserver((id) => onSeenRef.current(id), dwellMs, rows.current);
      observer.current.observe(el);
    },
    [dwellMs],
  );
}
