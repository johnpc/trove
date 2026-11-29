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

export type ToastState = { status: 'hidden' } | { status: 'visible'; toast: ToastPayload };

export type ToastEvent =
  { type: 'SHOW'; toast: ToastPayload } | { type: 'DISMISS' } | { type: 'EXPIRE' };

export const initialToast: ToastState = { status: 'hidden' };

export function toastTransition(_state: ToastState, event: ToastEvent): ToastState {
  switch (event.type) {
    case 'SHOW':
      return { status: 'visible', toast: event.toast };
    case 'DISMISS':
    case 'EXPIRE':
      return initialToast;
  }
}
