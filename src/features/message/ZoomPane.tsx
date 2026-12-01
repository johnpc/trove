import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { distance, pinchZoom, toggleZoom } from './zoom';

/** Measure with the transform off: how wide the content wants to be against its box. */
function fitFactor(el: HTMLElement): number {
  el.style.transform = '';
  el.style.width = '';
  const natural = el.scrollWidth;
  const room = el.clientWidth;
  return natural > room + 1 && room > 0 ? room / natural : 1;
}

/** Two fingers on the pane scale it; the browser keeps one-finger panning
 * (touch-action: pan-x pan-y in CSS). Native listeners: React's touch events
 * are passive and could not stop the page from pinching along. */
function usePinch(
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

/** The body at the size you want, as in Mail: a wide layout is scaled to fit
 * the paper, a pinch zooms in (then one finger pans), a double-tap toggles
 * fit and natural size. Key it by message: the fit belongs to one body. */
export function ZoomPane({ children }: { children: ReactNode }) {
  const pane = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  const [zoom, setZoom] = useState(1);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setFit(fitFactor(el));
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el.parentElement ?? el);
    return () => ro.disconnect();
  }, []);
  usePinch(pane, fit, setZoom);
  const scale = fit * zoom;
  return (
    <div
      ref={pane}
      className="mail__zoom"
      data-testid="message-zoom"
      data-scale={scale.toFixed(2)}
      onDoubleClick={() => setZoom((z) => toggleZoom(z, fit))}
    >
      <div
        ref={box}
        className="mail__zoomed"
        style={scale !== 1 ? { transform: `scale(${scale})`, width: `${100 / scale}%` } : undefined}
      >
        {children}
      </div>
    </div>
  );
}
