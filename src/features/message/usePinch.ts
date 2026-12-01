import { useEffect } from 'react';
import { distance, pinchZoom } from './zoom';

/** Two fingers on the pane scale it; the browser keeps one-finger panning
 * (touch-action: pan-x pan-y in CSS). Native listeners: React's touch events
 * are passive and could not stop the page from pinching along. */
export function usePinch(
  pane: { current: HTMLElement | null },
  fit: number,
  setZoom: (f: (z: number) => number) => void,
) {
  useEffect(() => {
    const el = pane.current;
    if (!el) return;
    let start: { dist: number; zoom: number } | null = null;
    let zoom = 1;
    const begin = (e: TouchEvent) => {
      if (e.touches.length === 2) start = { dist: distance(e.touches[0], e.touches[1]), zoom };
    };
    const move = (e: TouchEvent) => {
      if (!start || e.touches.length !== 2) return;
      e.preventDefault();
      const next = pinchZoom(start.zoom, start.dist, distance(e.touches[0], e.touches[1]), fit);
      zoom = next;
      setZoom(() => next);
    };
    const end = () => {
      start = null;
    };
    el.addEventListener('touchstart', begin, { passive: true });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
    return () => {
      el.removeEventListener('touchstart', begin);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', end);
    };
  }, [pane, fit, setZoom]);
}
