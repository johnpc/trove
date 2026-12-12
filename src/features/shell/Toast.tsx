import { useEffect, useReducer } from 'react';
import { useLocation } from 'react-router-dom';
import { initialToast, toastTransition } from '../../state/toast';
import { useToastClock, useUndoFocus } from './useToastClock';
import './Toast.css';

/** A single transient toast, bottom-center, above the sweep bar. Driven by the
 * toast machine: SHOW from the bus (arming an EXPIRE timer), DISMISS from the
 * close button, NAVIGATE on a route change (a toast about the last screen is
 * stale on this one, unless it was shown moments ago), and the action runs then
 * dismisses. role=alert for AT. */
export function Toast() {
  const [state, dispatch] = useReducer(toastTransition, initialToast);
  const { pathname } = useLocation();

  useEffect(() => {
    dispatch({ type: 'NAVIGATE', at: Date.now() });
  }, [pathname]);

  const { timer, arm } = useToastClock(dispatch);
  const { action, ours } = useUndoFocus(state.status === 'visible' ? state.shownAt : null);

  if (state.status === 'hidden') return null;
  const { toast } = state;
  return (
    <div className="tv-toast-layer">
      <div
        className="tv-toast"
        role="alert"
        data-testid="app-toast"
        // A person reaching the toast (Tab, or a mouse over it) stops its clock;
        // the focus Undo takes on its own does not.
        onFocus={() => ours.current || clearTimeout(timer.current)}
        onBlur={(e) => {
          // Leaving the toast entirely: the clock runs again from the start.
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) arm(toast.durationMs);
        }}
        onPointerEnter={(e) => e.pointerType === 'mouse' && clearTimeout(timer.current)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && arm(toast.durationMs)}
      >
        <span className="tv-toast__msg">{toast.message}</span>
        {toast.action && (
          <button
            ref={action}
            className="tv-toast__action"
            data-testid="app-toast-action"
            onClick={() => {
              // Dismiss first: an action may show its own toast (Undo → "Restored…"),
              // and a dismiss after it would swallow that.
              dispatch({ type: 'DISMISS' });
              toast.action?.run();
            }}
          >
            {toast.action.label}
          </button>
        )}
        <button
          className="tv-toast__close"
          aria-label="Dismiss"
          onClick={() => dispatch({ type: 'DISMISS' })}
        >
          ×
        </button>
      </div>
    </div>
  );
}
