import { useEffect, useRef, type Dispatch } from 'react';
import type { ToastEvent } from '../../state/toast';
import { onToast } from './toastBus';

/** The toast's clock: armed on SHOW from the bus, re-armable by the component
 * (focus leaving the toast), and Escape dismisses like any transient layer. */
export function useToastClock(dispatch: Dispatch<ToastEvent>) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const arm = (ms: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => dispatch({ type: 'EXPIRE' }), ms);
  };
  useEffect(() => {
    const off = onToast((toast) => {
      dispatch({ type: 'SHOW', toast, at: Date.now() });
      arm(toast.durationMs);
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dispatch({ type: 'DISMISS' });
    };
    window.addEventListener('keydown', onKey);
    return () => {
      off();
      clearTimeout(timer.current);
      window.removeEventListener('keydown', onKey);
    };
    // The clock belongs to the mount; `arm` closes over a stable ref and dispatch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { timer, arm };
}

/** Undo is the one thing worth reaching: it takes focus when a toast appears,
 * unless the person is mid-typing or mid-drag (then the field or handle keeps it). */
export function useUndoFocus(shownAt: number | null) {
  const action = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!shownAt || !action.current) return;
    const active = document.activeElement as HTMLElement | null;
    const typing = !!active?.closest(
      'input, textarea, [contenteditable], ion-input, ion-searchbar',
    );
    const dragging = !!active?.closest('.sweep__handle');
    if (!typing && !dragging) action.current.focus();
  }, [shownAt]);
  return action;
}
