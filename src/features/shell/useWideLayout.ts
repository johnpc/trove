import { useSyncExternalStore } from 'react';

/** The sidebar replaces the tab bar (a compact rail on tablets). */
export const RAIL_QUERY = '(min-width: 768px)';
/** The inbox splits into a list column and a reading pane. */
export const WIDE_QUERY = '(min-width: 1024px)';

const query = (q: string) =>
  typeof window === 'undefined' || typeof window.matchMedia !== 'function'
    ? null
    : window.matchMedia(q);

/** A media query as React state. Mirrors the CSS breakpoints, so markup and
 * layout always agree. */
function useMediaQuery(q: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const mq = query(q);
      if (!mq) return () => undefined;
      mq.addEventListener('change', notify);
      return () => mq.removeEventListener('change', notify);
    },
    () => query(q)?.matches ?? false,
    () => false,
  );
}

/** True when the inbox shows list + reading pane (≥1024px). */
export const useWideLayout = () => useMediaQuery(WIDE_QUERY);
/** True when the sidebar (or its compact rail) is the navigation (≥768px). */
export const useRailLayout = () => useMediaQuery(RAIL_QUERY);
