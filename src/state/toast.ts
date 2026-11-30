/** One transient message at a time; a new one replaces the current. */
export interface ToastAction {
  label: string;
  run: () => void;
}
export interface ToastPayload {
  message: string;
  action?: ToastAction;
  /** How long the toast stays up. Undo toasts ask for longer than notices. */
  durationMs: number;
}

export type ToastState =
  { status: 'hidden' } | { status: 'visible'; toast: ToastPayload; shownAt: number };

/** A toast shown just before a navigation (Undo after an archive that also
 * left the detail view) must survive it; anything older is stale on the new screen. */
export const NAVIGATE_GRACE_MS = 1500;

export type ToastEvent =
  | { type: 'SHOW'; toast: ToastPayload; at: number }
  | { type: 'DISMISS' }
  | { type: 'EXPIRE' }
  | { type: 'NAVIGATE'; at: number };

export const initialToast: ToastState = { status: 'hidden' };

export function toastTransition(state: ToastState, event: ToastEvent): ToastState {
  switch (event.type) {
    case 'SHOW':
      return { status: 'visible', toast: event.toast, shownAt: event.at };
    case 'DISMISS':
    case 'EXPIRE':
      return initialToast;
    case 'NAVIGATE':
      if (state.status === 'visible' && event.at - state.shownAt < NAVIGATE_GRACE_MS) return state;
      return initialToast;
  }
}
