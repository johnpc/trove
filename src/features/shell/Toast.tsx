import { useEffect, useReducer } from 'react';
import { useLocation } from 'react-router-dom';
import { initialToast, toastTransition } from '../../state/toast';
import { onToast } from './toastBus';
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

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const off = onToast((toast) => {
      dispatch({ type: 'SHOW', toast, at: Date.now() });
      clearTimeout(timer);
      timer = setTimeout(() => dispatch({ type: 'EXPIRE' }), toast.durationMs);
    });
    return () => {
      off();
      clearTimeout(timer);
    };
  }, []);

  if (state.status === 'hidden') return null;
  const { toast } = state;
  return (
    <div className="tv-toast-layer">
      <div className="tv-toast" role="alert" data-testid="app-toast">
        <span className="tv-toast__msg">{toast.message}</span>
        {toast.action && (
          <button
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
