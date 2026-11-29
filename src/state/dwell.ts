/** When does a row count as SEEN? Not when it paints — when it has sat mostly
 * on screen long enough to be glanced at. Leaving early resets the clock. */
export const SEEN_DWELL_MS = 1200;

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
