/** Seen is CLIENT-SIDE and PER SESSION: which rows the person has glanced at
 * in the list since the app opened. It is never written to the server and it
 * resets when the app is killed. (The provider's `read` flag is a different,
 * server-side fact.)
 *
 * Two refinements keep the sweep honest:
 * - **held** — while the handle is grabbed, the count must not grow under the
 *   thumb; marks that land then are *deferred*, not lost, and fold in on release.
 * - **suppressed** — a row Undo brought back as unseen must stay unseen until
 *   it genuinely leaves the screen; the observer re-dwelling the remounted row
 *   must not re-arm the very sweep the person just reversed. */
export interface SeenState {
  seen: ReadonlySet<string>;
  held: boolean;
  deferred: ReadonlySet<string>;
  suppressed: ReadonlySet<string>;
}

export type SeenEvent =
  | { type: 'MARK'; id: string }
  | { type: 'UNSEE'; ids: string[] }
  | { type: 'HOLD' }
  | { type: 'RELEASE' }
  /** The row left the screen: a later dwell may count again. */
  | { type: 'LEFT'; id: string }
  | { type: 'RESET' };

const EMPTY: ReadonlySet<string> = new Set();
export const initialSeen: SeenState = {
  seen: EMPTY,
  held: false,
  deferred: EMPTY,
  suppressed: EMPTY,
};

const without = (set: ReadonlySet<string>, ids: Iterable<string>) => {
  const next = new Set(set);
  for (const id of ids) next.delete(id);
  return next.size === set.size ? set : next;
};
const withAll = (set: ReadonlySet<string>, ids: Iterable<string>) => {
  const next = new Set(set);
  for (const id of ids) next.add(id);
  return next.size === set.size ? set : next;
};

/** A glance lands in `seen`, or waits in `deferred` while the handle is held;
 * a suppressed (just-undone) or already-seen row changes nothing. */
function mark(state: SeenState, id: string): SeenState {
  if (state.suppressed.has(id) || state.seen.has(id)) return state;
  if (state.held) return { ...state, deferred: withAll(state.deferred, [id]) };
  return { ...state, seen: withAll(state.seen, [id]) };
}

/** Undo: out of seen and deferred, and suppressed until the row leaves the screen. */
const unsee = (state: SeenState, ids: string[]): SeenState => ({
  ...state,
  seen: without(state.seen, ids),
  deferred: without(state.deferred, ids),
  suppressed: withAll(state.suppressed, ids),
});

export function seenTransition(state: SeenState, event: SeenEvent): SeenState {
  switch (event.type) {
    case 'MARK':
      return mark(state, event.id);
    case 'UNSEE':
      return unsee(state, event.ids);
    case 'HOLD':
      return state.held ? state : { ...state, held: true };
    case 'RELEASE':
      if (!state.held) return state;
      return { ...state, held: false, seen: withAll(state.seen, state.deferred), deferred: EMPTY };
    case 'LEFT':
      return state.suppressed.has(event.id)
        ? { ...state, suppressed: without(state.suppressed, [event.id]) }
        : state;
    case 'RESET':
      return initialSeen;
  }
}

/** Whether a mark for this row would take right now (not suppressed, not held). */
export const accepts = (state: SeenState, id: string) => !state.suppressed.has(id) && !state.held;
