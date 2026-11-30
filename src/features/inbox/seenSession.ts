import { useSyncExternalStore } from 'react';
import { initialSeen, seenTransition, type SeenEvent, type SeenState } from '../../state/seen';

/** The per-session seen set, held in memory for the life of the app process —
 * so it empties when the app is killed, and marking a row costs no network. */
let state: SeenState = initialSeen;
const listeners = new Set<() => void>();

function dispatchSeen(event: SeenEvent): void {
  const next = seenTransition(state, event);
  if (next === state) return;
  state = next;
  for (const l of listeners) l();
}

export const markSeen = (id: string) => dispatchSeen({ type: 'MARK', id });
export const unsee = (ids: string[]) => dispatchSeen({ type: 'UNSEE', ids });
export const resetSeen = () => dispatchSeen({ type: 'RESET' });
export const getSeen = () => state;

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** The current seen set; re-renders only when it actually changes. */
export function useSeen(): SeenState {
  return useSyncExternalStore(subscribe, getSeen, getSeen);
}
