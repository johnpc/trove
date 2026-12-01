import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { showToast } from './toastBus';

/** Where a hand-off page sends the person once its exchange settles, and
 * what (if anything) to tell them on the way. */
export interface Landing {
  to: string;
  note?: string;
}

/** The one shape every redirect landing page has (Google sign-in, Gmail
 * consent): exchange what the URL carried, then go somewhere — exactly once
 * per page, and only if the person is still on it.
 *
 * Once: the router re-renders the page and StrictMode re-runs its effect while
 * the exchange is in flight, and the URL's one-time state reads as "not ours"
 * on a second pass. Still here: leaving mid-exchange used to yank the person
 * back to wherever the exchange pointed, seconds later, from a page they had
 * already left. The two pages each carried their own copy of this. */
export function useHandoff(exchange: () => Promise<Landing>): void {
  const navigate = useNavigate();
  const run = useRef(exchange);
  const started = useRef(false);
  const here = useRef(false);
  useEffect(() => {
    here.current = true;
    if (!started.current) {
      started.current = true;
      void run.current().then((landing) => {
        if (!here.current) return;
        if (landing.note) showToast(landing.note);
        navigate(landing.to, { replace: true });
      });
    }
    return () => {
      here.current = false;
    };
  }, [navigate]);
}

/** An error's own words, or the page's fallback. */
export const reason = (e: Error | null | undefined, fallback: string): string =>
  e?.message || fallback;
