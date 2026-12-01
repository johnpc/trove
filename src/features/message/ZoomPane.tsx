import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { fitScale, overflows, toggleZoom } from './zoom';
import { usePinch } from './usePinch';

/** What the body wants to be, and the scale that fits it. A transform is a
 * paint-time thing: it never changes `scrollWidth`, so the box can be measured
 * while it is scaled — and must NOT have its style cleared to measure, which
 * is how the scale came to be wiped the moment it was applied (the resize
 * observer saw the change, measured, cleared it, and the mail stayed clipped).
 * The room comes from the PANE: the box is laid out at the sender's width
 * (`width: max-content`), so it is always exactly as wide as its content. */
function measureBox(el: HTMLElement) {
  const room = el.parentElement?.parentElement?.clientWidth ?? 0;
  const width = el.scrollWidth;
  const height = el.scrollHeight;
  return { fit: fitScale(width, room), width, height, room };
}

/** Everything that can change how wide the body wants to be: the pane's own
 * size, the box's content settling, and — the one that mattered — an image
 * arriving. A newsletter whose width comes from a 600px image measures as
 * fitting while that image is still loading, and overflowed ever after. */
function useRemeasure(box: { current: HTMLElement | null }, measure: () => void) {
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    measure();
    const onLoad = () => measure();
    // Capture: `load` on an <img> does not bubble.
    el.addEventListener('load', onLoad, true);
    el.addEventListener('error', onLoad, true);
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => measure());
    if (ro) {
      ro.observe(el);
      const pane = el.parentElement?.parentElement;
      if (pane) ro.observe(pane);
    }
    return () => {
      el.removeEventListener('load', onLoad, true);
      el.removeEventListener('error', onLoad, true);
      ro?.disconnect();
    };
  }, [box, measure]);
}

/** The body at the size you want, as in Mail: a wide layout is scaled to fit
 * the paper, a pinch zooms in (then one finger pans), a double-tap toggles
 * fit and natural size. Key it by message: the fit belongs to one body. */
export function ZoomPane({ children }: { children: ReactNode }) {
  const pane = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ fit: 1, width: 0, height: 0, room: 0 });
  const [zoom, setZoom] = useState(1);
  const measure = useCallback(() => {
    const el = box.current;
    if (el) setSize(measureBox(el));
  }, []);
  useRemeasure(box, measure);
  usePinch(pane, size.fit, setZoom);
  const scale = size.fit * zoom;
  const scaled = scale !== 1 && size.height > 0;
  // Pan when there is anything to pan to: zoomed in, or held at the fit floor
  // (a body too wide even at MIN_FIT would otherwise be clipped with no way in).
  const pans = zoom > 1 || overflows(size.width, size.room, scale);
  return (
    <div
      ref={pane}
      className={`mail__zoom${pans ? ' mail__zoom--panning' : ''}`}
      data-testid="message-zoom"
      data-scale={scale.toFixed(2)}
      onDoubleClick={() => setZoom((z) => toggleZoom(z, size.fit))}
    >
      {/* The shell is the size the body ends up on screen, so a body shrunk to
          fit leaves no blank band under it and nothing to scroll sideways
          into; the box inside keeps the sender's own layout width. */}
      <div
        className="mail__zoom-shell"
        style={
          scaled
            ? { height: `${size.height * scale}px`, width: `${size.width * scale}px` }
            : undefined
        }
      >
        <div
          ref={box}
          className="mail__zoomed"
          style={scale !== 1 ? { transform: `scale(${scale})` } : undefined}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
