import { useEffect } from 'react';

/** Browsers that size a field to its content need no help — and an inline
 * height set by script would TAKE OVER from them (that is how the Cc line on a
 * phone ended up one line tall with its second line cut off). */
const browserSizes = () =>
  typeof CSS !== 'undefined' && !!CSS.supports && CSS.supports('field-sizing', 'content');

/** Grow to fit the lines where the browser does not (older WebKit — iOS is the
 * product's first platform). Measured again whenever the field's width changes,
 * since the number of lines depends on it. */
function fit(el: HTMLTextAreaElement | null) {
  if (!el || browserSizes()) return;
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight}px`;
}

export function useFit(ref: { current: HTMLTextAreaElement | null }, value: string) {
  useEffect(() => fit(ref.current), [ref, value]);
  useEffect(() => {
    const el = ref.current;
    if (!el || browserSizes() || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => fit(el));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
}
