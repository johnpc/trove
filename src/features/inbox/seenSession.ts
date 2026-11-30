import { useSyncExternalStore } from 'react';
import { initialSeen, seenTransition, type SeenEvent, type SeenState } from '../../state/seen';

/** The per-session seen set, held in memory for the life of the app process —
 * so it empties when the app is killed, and marking a row costs no network.
 * Holding the sweep handle defers new marks; Undo suppresses re-marks until
 * the row leaves the screen (both are the `seen` machine's business). */
let state: SeenState = initialSeen;
const listeners = new Set<() => void>();

function dispatchSeen(event: SeenEvent): void {
  const next = seenTransition(state, event);
  if (next === state) return;
  state = next;
  for (const l of listeners) l();
}

/** While the sweep handle is held, nothing new becomes seen: what you commit to
 * archiving must not grow under your thumb. Marks made meanwhile land on release. */
export const pauseSeen = (on: boolean) => dispatchSeen({ type: on ? 'HOLD' : 'RELEASE' });
export const markSeen = (id: string) => dispatchSeen({ type: 'MARK', id });
export const unsee = (ids: string[]) => dispatchSeen({ type: 'UNSEE', ids });
/** The row left the screen: an Undo's suppression ends for it. */
export const leftScreen = (id: string) => dispatchSeen({ type: 'LEFT', id });
export const resetSeen = () => dispatchSeen({ type: 'RESET' });
export const getSeen = () => state.seen;
/** Whether a mark would take right now (the observer asks before giving up on a row). */
export const seenAccepts = (id: string) => !state.suppressed.has(id) && !state.held;

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** The current seen set; re-renders only when it actually changes. */
export function useSeen(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, getSeen, getSeen);
}
