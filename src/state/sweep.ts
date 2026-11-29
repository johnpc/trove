/** The multiswipe handle: idle until grabbed, dragging while the pointer is
 * down, then released — far enough fires, otherwise it springs back. */
export const HANDLE_PX = 56;
const FIRE_RATIO = 0.85;

export type SweepState =
  { status: 'idle' } | { status: 'dragging'; startX: number; travel: number; dx: number };

export type SweepEvent =
  | { type: 'GRAB'; x: number; trackWidth: number }
  | { type: 'MOVE'; x: number }
  | { type: 'RELEASE' };

export const initialSweep: SweepState = { status: 'idle' };

/** How far the handle can travel inside a track of the given width. */
export const travelFor = (trackWidth: number): number => Math.max(trackWidth - HANDLE_PX - 8, 0);

const clamp = (dx: number, max: number) => Math.min(Math.max(dx, 0), max);

export function sweepTransition(state: SweepState, event: SweepEvent): SweepState {
  switch (event.type) {
    case 'GRAB':
      return { status: 'dragging', startX: event.x, travel: travelFor(event.trackWidth), dx: 0 };
    case 'MOVE':
      if (state.status !== 'dragging') return state;
      return { ...state, dx: clamp(event.x - state.startX, state.travel) };
    case 'RELEASE':
      return initialSweep;
  }
}

/** Whether letting go NOW fires the sweep. */
export const firesOnRelease = (state: SweepState): boolean =>
  state.status === 'dragging' && state.travel > 0 && state.dx >= state.travel * FIRE_RATIO;

export const dragOffset = (state: SweepState): number =>
  state.status === 'dragging' ? state.dx : 0;

/** 0..1 along the track. */
export const progress = (state: SweepState): number =>
  state.status === 'dragging' && state.travel > 0 ? state.dx / state.travel : 0;
