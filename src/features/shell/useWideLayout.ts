import { useSyncExternalStore } from 'react';

export const WIDE_QUERY = '(min-width: 768px)';

const query = () =>
  typeof window === 'undefined' || typeof window.matchMedia !== 'function'
    ? null
    : window.matchMedia(WIDE_QUERY);

const subscribe = (notify: () => void) => {
  const q = query();
  if (!q) return () => undefined;
  q.addEventListener('change', notify);
  return () => q.removeEventListener('change', notify);
};
const read = () => query()?.matches ?? false;

/** True on screens wide enough for the sidebar + list + reading pane layout
 * (≥768px: iPads get a compact rail, desktops the full sidebar). Mirrors the
 * CSS breakpoint, so markup and layout always agree. */
export function useWideLayout(): boolean {
  return useSyncExternalStore(subscribe, read, () => false);
}
