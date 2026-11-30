/** Seen is CLIENT-SIDE and PER SESSION: which rows the person has glanced at
 * in the list since the app opened. It is never written to the server and it
 * resets when the app is killed. (The provider's `read` flag is a different,
 * server-side fact.) The machine is a set with three events. */
export type SeenState = ReadonlySet<string>;

export type SeenEvent =
  { type: 'MARK'; id: string } | { type: 'UNSEE'; ids: string[] } | { type: 'RESET' };

export const initialSeen: SeenState = new Set();

export function seenTransition(state: SeenState, event: SeenEvent): SeenState {
  switch (event.type) {
    case 'MARK':
      if (state.has(event.id)) return state;
      return new Set(state).add(event.id);
    case 'UNSEE': {
      const next = new Set(state);
      for (const id of event.ids) next.delete(id);
      return next.size === state.size ? state : next;
    }
    case 'RESET':
      return initialSeen;
  }
}
