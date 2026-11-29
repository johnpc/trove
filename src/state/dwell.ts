/** When does a row count as SEEN? Not when it paints — when it has sat mostly
 * on screen long enough to be glanced at, AND the person is actually there
 * (they have scrolled, touched, moved the pointer or typed since the list
 * appeared — an untouched tablet must not read its whole first screen for
 * you). Leaving early resets the clock. Rows under the sweep pill don't count. */
export const SEEN_DWELL_MS = 1200;
/** Height (px) at the bottom of the viewport the sweep pill covers; rows there are not "on screen". */
export const PILL_COVER_PX = 150;

export type DwellState = { status: 'unseen' } | { status: 'dwelling' } | { status: 'seen' };

export type DwellEvent = { type: 'ENTER' } | { type: 'LEAVE' } | { type: 'TIMEOUT' };

export const initialDwell: DwellState = { status: 'unseen' };

export function dwellTransition(state: DwellState, event: DwellEvent): DwellState {
  if (state.status === 'seen') return state; // terminal
  switch (event.type) {
    case 'ENTER':
      return { status: 'dwelling' };
    case 'LEAVE':
      return { status: 'unseen' };
    case 'TIMEOUT':
      return state.status === 'dwelling' ? { status: 'seen' } : state;
  }
}
