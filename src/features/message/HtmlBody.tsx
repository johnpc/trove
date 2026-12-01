import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { sanitizeHtml } from './mailHtml';

/** A mail body the sender wrote in HTML, sanitized before it renders. Images
 * load as sent — the owner's call, as in Mail. */
export function HtmlBody({ html }: { html: string }) {
  const safe = useMemo(() => sanitizeHtml(html), [html]);
  const box = useRef<HTMLDivElement>(null);
  const scale = useFitScale(box, safe);
  return (
    <div className="mail__body mail__body--html" data-testid="message-body">
      {/* Sanitized above: scripts, styles and event handlers are gone. A body
          laid out wider than the paper (a 600px template on a phone) is scaled
          to fit, the way Mail shows it, instead of clipping at the edge. */}
      <div
        ref={box}
        className="mail__html"
        style={scale < 1 ? { transform: `scale(${scale})`, width: `${100 / scale}%` } : undefined}
        dangerouslySetInnerHTML={{ __html: safe }}
      />
    </div>
  );
}

/** Measure with the transform off: how wide the HTML wants to be against its box. */
function fitFactor(el: HTMLDivElement): number {
  el.style.transform = '';
  el.style.width = '';
  const natural = el.scrollWidth;
  const room = el.clientWidth;
  return natural > room + 1 && room > 0 ? room / natural : 1;
}

/** The factor that fits the body's natural width into its box, re-measured
 * when the HTML or the box's width changes; 1 when it already fits. */
function useFitScale(box: { current: HTMLDivElement | null }, html: string): number {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(fitFactor(el));
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(fit);
    ro.observe(el.parentElement ?? el);
    return () => ro.disconnect();
  }, [box, html]);
  return scale;
}
