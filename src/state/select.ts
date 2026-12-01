/** Choosing several messages at once ("Edit" in Mail). Off until asked for;
 * while it is on, a tap on a row picks it instead of opening it. */
export interface SelectState {
  active: boolean;
  /** The chosen ids, in no particular order. */
  ids: ReadonlySet<string>;
}

export type SelectEvent =
  | { type: 'ENTER' }
  | { type: 'EXIT' }
  | { type: 'TOGGLE'; id: string }
  /** Every id on screen; picking all of an already-full list clears it. */
  | { type: 'ALL'; ids: readonly string[] };

export const initialSelect: SelectState = { active: false, ids: new Set() };

/** What the list offers the chosen rows: nothing until at least one is picked. */
export const chosenCount = (s: SelectState) => s.ids.size;

/** The set with one id flipped: in if it was out, out if it was in. */
function flipped(ids: ReadonlySet<string>, id: string): Set<string> {
  const next = new Set(ids);
  if (!next.delete(id)) next.add(id);
  return next;
}

/** Everything on screen — or nothing, when everything was already picked. */
function allOrNone(ids: ReadonlySet<string>, shown: readonly string[]): Set<string> {
  const full = shown.every((id) => ids.has(id));
  return new Set(full ? [] : shown);
}

export function selectTransition(state: SelectState, event: SelectEvent): SelectState {
  // Outside select mode a tap is an open, never a pick; only ENTER changes that.
  if (!state.active) return event.type === 'ENTER' ? { active: true, ids: new Set() } : state;
  switch (event.type) {
    case 'ENTER':
      return state;
    case 'EXIT':
      return initialSelect;
    case 'TOGGLE':
      return { ...state, ids: flipped(state.ids, event.id) };
    case 'ALL':
      // An empty list has nothing to pick, so All is not a way to clear one.
      return event.ids.length ? { ...state, ids: allOrNone(state.ids, event.ids) } : state;
  }
}

/** The title over a list being edited, Mail's: a count, or an invitation. */
export const selectTitle = (count: number) => {
  if (count === 0) return 'Select messages';
  return count === 1 ? '1 selected' : `${count} selected`;
};
