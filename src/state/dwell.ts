/** When does a row count as SEEN? As soon as it is mostly on screen while its
 * list is the page in front and the app is in the foreground — the first screen
 * at launch included (waiting for a scroll left what you had plainly read
 * unseen). A list Ionic keeps mounted behind another page does not count until
 * it is in front. Rows under the sweep pill don't count.
 *
 * No dwell: a 1.2 s one meant nothing counted while you scrolled, and when you
 * stopped the whole screen turned at once, a beat later — batchy. A fling now
 * counts too (John's call, Dec 2026: Undo covers it). */
export const SEEN_DWELL_MS = 0;
/** Extra wait for a row at the bottom of the screen over one at the top, so a
 * screen that turns at once (the first one at launch) goes in reading order. */
export const SEEN_WAVE_MS = 200;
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
