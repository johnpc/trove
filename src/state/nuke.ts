/** The mailbox clean-up ("nuke"): pick a cutoff, confirm, run once, see the
 * result. A second CONFIRM while running is ignored; a new cutoff after a run
 * starts the cycle again. */
export type NukePreset = 'day' | 'week' | 'month' | 'date';

export type NukeState =
  | { status: 'picking'; preset: NukePreset; date: string | null }
  | { status: 'confirming'; preset: NukePreset; date: string | null }
  | { status: 'running'; preset: NukePreset; date: string | null }
  | { status: 'done'; preset: NukePreset; date: string | null; archived: number }
  | { status: 'failed'; preset: NukePreset; date: string | null; error: string };

export type NukeEvent =
  | { type: 'PRESET'; preset: NukePreset }
  | { type: 'DATE'; date: string | null }
  | { type: 'ASK' }
  | { type: 'CANCEL' }
  | { type: 'CONFIRM' }
  | { type: 'DONE'; archived: number }
  | { type: 'FAILED'; error: string }
  /** Undo brought the mail back: offer the clean-up again. */
  | { type: 'RESET' };

export const initialNuke: NukeState = { status: 'picking', preset: 'week', date: null };

const pick = (s: NukeState, patch: Partial<Pick<NukeState, 'preset' | 'date'>>): NukeState => ({
  status: 'picking',
  preset: patch.preset ?? s.preset,
  date: patch.date === undefined ? s.date : patch.date,
});

/** What the run reports back; only a running clean-up can finish. */
function settle(state: NukeState, event: NukeEvent): NukeState {
  if (state.status !== 'running') return state;
  if (event.type === 'DONE')
    return { ...pick(state, {}), status: 'done', archived: event.archived };
  if (event.type === 'FAILED') return { ...pick(state, {}), status: 'failed', error: event.error };
  return state;
}

export function nukeTransition(state: NukeState, event: NukeEvent): NukeState {
  switch (event.type) {
    case 'PRESET':
      return state.status === 'running' ? state : pick(state, { preset: event.preset });
    case 'DATE':
      return state.status === 'running' ? state : pick(state, { date: event.date });
    case 'ASK':
      return state.status === 'running' ? state : { ...pick(state, {}), status: 'confirming' };
    case 'CANCEL':
      return state.status === 'confirming' ? pick(state, {}) : state;
    case 'CONFIRM':
      return state.status === 'confirming' ? { ...pick(state, {}), status: 'running' } : state;
    case 'DONE':
    case 'FAILED':
      return settle(state, event);
    case 'RESET':
      return state.status === 'done' ? pick(state, {}) : state;
  }
}
