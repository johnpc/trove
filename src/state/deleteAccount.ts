/** Deleting the account: ask, confirm, run once. When it succeeds the session
 * is gone and the auth machine takes over; a failure stays on screen until the
 * person asks again. A second CONFIRM while deleting is ignored. */
export type DeleteAccountState =
  | { status: 'idle'; error: null }
  | { status: 'confirming'; error: null }
  | { status: 'deleting'; error: null }
  | { status: 'failed'; error: string };

export type DeleteAccountEvent =
  | { type: 'ASK' }
  | { type: 'CANCEL' }
  | { type: 'CONFIRM' }
  | { type: 'DONE' }
  | { type: 'FAILED'; error: string };

export const initialDeleteAccount: DeleteAccountState = { status: 'idle', error: null };

export function deleteAccountTransition(
  state: DeleteAccountState,
  event: DeleteAccountEvent,
): DeleteAccountState {
  switch (event.type) {
    case 'ASK':
      return state.status === 'deleting' ? state : { status: 'confirming', error: null };
    case 'CANCEL':
      return state.status === 'confirming' ? initialDeleteAccount : state;
    case 'CONFIRM':
      return state.status === 'confirming' ? { status: 'deleting', error: null } : state;
    case 'DONE':
      return state.status === 'deleting' ? initialDeleteAccount : state;
    case 'FAILED':
      return state.status === 'deleting' ? { status: 'failed', error: event.error } : state;
  }
}
