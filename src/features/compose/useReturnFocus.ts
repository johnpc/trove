import { useEffect, useRef } from 'react';
import { skipToContent } from '../shell/skipToContent';

/** Compose takes the reading pane while it is open. When it closes, its Cancel
 * and Send buttons go with it, and focus fell to the document body — the next
 * Tab started again at the top of the page. This puts focus back where it came
 * from, or on the list if that opener has gone too. */
export function useReturnFocus(): void {
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = typeof document === 'undefined' ? null : document.activeElement;
    // The body is where focus goes when nothing holds it: not an opener.
    opener.current = el instanceof HTMLElement && el !== document.body ? el : null;
    return () => {
      const back = opener.current;
      if (back?.isConnected) back.focus();
      else skipToContent();
    };
  }, []);
}
