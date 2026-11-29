import { useCallback } from 'react';

const STARTS = ['mousedown', 'touchstart'] as const;
const stop = (e: Event) => e.stopPropagation();

/**
 * Ref callback that claims an element's drag for itself. Ionic's gestures
 * (swipe-to-go-back lives on the router outlet and starts within 50px of the
 * left edge, right where the sweep handle rests) listen to native mousedown /
 * touchstart on ancestors; React's synthetic handlers run too late to stop
 * those, so the listeners are attached natively here.
 */
export function useOwnGesture() {
  return useCallback((el: HTMLElement | null) => {
    if (!el) return;
    for (const type of STARTS) el.addEventListener(type, stop, { passive: true });
  }, []);
}
