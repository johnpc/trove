import { useCallback, useReducer } from 'react';
import { dataClient, unwrap } from '../../lib/dataClient';
import { deleteAccountTransition, initialDeleteAccount } from '../../state/deleteAccount';
import { useAuth } from '../auth/useAuth';
import { showToast } from '../shell/toastBus';

const FALLBACK = 'Could not delete the account. Try again.';

/** Deleting the account, on the `deleteAccount` machine: the server purges
 * every mailbox with its mail first, then the sign-in itself goes and
 * AuthRedirects shows the welcome screen. A failure stays on screen; asking
 * again clears it. */
export function useDeleteAccount() {
  const [state, dispatch] = useReducer(deleteAccountTransition, initialDeleteAccount);
  const { deleteAccount: deleteSignIn } = useAuth();

  const confirm = useCallback(async () => {
    if (state.status !== 'confirming') return;
    dispatch({ type: 'CONFIRM' });
    try {
      unwrap(await dataClient.mutations.deleteAccount());
      await deleteSignIn();
      showToast('Your account is deleted.');
      dispatch({ type: 'DONE' });
    } catch (e) {
      dispatch({ type: 'FAILED', error: e instanceof Error ? e.message : FALLBACK });
    }
  }, [state.status, deleteSignIn]);

  const ask = useCallback(() => dispatch({ type: 'ASK' }), []);
  const cancel = useCallback(() => dispatch({ type: 'CANCEL' }), []);
  return { state, ask, cancel, confirm };
}
