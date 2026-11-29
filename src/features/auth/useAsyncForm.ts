import { useCallback, useReducer } from 'react';
import { formTransition, initialForm, isBusy } from '../../state/asyncForm';

/** Shared submit plumbing for the auth forms, driven by the asyncForm machine:
 * one action in flight at a time, a human-readable error when it fails. */
export function useAsyncForm(fallbackError: string) {
  const [state, dispatch] = useReducer(formTransition, initialForm);
  const busy = isBusy(state);

  const run = useCallback(
    async (action: () => Promise<void>) => {
      if (busy) return;
      dispatch({ type: 'SUBMIT' });
      try {
        await action();
        dispatch({ type: 'SUCCEEDED' });
      } catch (e) {
        dispatch({ type: 'FAILED', error: e instanceof Error ? e.message : fallbackError });
      }
    },
    [busy, fallbackError],
  );

  return { error: state.error, busy, run };
}
