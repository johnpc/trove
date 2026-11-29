/** A tiny pub/sub for transient app messages (a failed save, or a note with an
 * action like "Undo"). Framework-agnostic + side-effect free to import, so both
 * the query client (outside React) and the Toast component can use it. */
import type { ToastAction, ToastPayload } from '../../state/toast';

type Listener = (toast: ToastPayload) => void;

const listeners = new Set<Listener>();

/** Show a transient message, optionally with a single action button. */
export function showToast(message: string, action?: ToastAction, durationMs = 6000): void {
  for (const l of listeners) l({ message, action, durationMs });
}

/** Subscribe to messages; returns an unsubscribe. */
export function onToast(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
