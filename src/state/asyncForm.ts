/** One in-flight action at a time: a second SUBMIT while submitting is ignored,
 * so a double-tap can never fire twice. */
export type FormState =
  | { status: 'idle'; error: null }
  | { status: 'submitting'; error: null }
  | { status: 'failed'; error: string };

export type FormEvent =
  { type: 'SUBMIT' } | { type: 'SUCCEEDED' } | { type: 'FAILED'; error: string };

export const initialForm: FormState = { status: 'idle', error: null };

export function formTransition(state: FormState, event: FormEvent): FormState {
  switch (event.type) {
    case 'SUBMIT':
      return state.status === 'submitting' ? state : { status: 'submitting', error: null };
    case 'SUCCEEDED':
      return { status: 'idle', error: null };
    case 'FAILED':
      return { status: 'failed', error: event.error };
  }
}

/** True while the action runs — the button's disabled/busy flag. */
export const isBusy = (s: FormState): boolean => s.status === 'submitting';
