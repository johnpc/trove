import { useEffect, useId, useRef, type ReactNode } from 'react';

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

function useFit(ref: { current: HTMLTextAreaElement | null }, value: string) {
  useEffect(() => fit(ref.current), [ref, value]);
  useEffect(() => {
    const el = ref.current;
    if (!el || browserSizes() || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => fit(el));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
}

/** A To / Cc line: a one-line field that grows as the list wraps, so every
 * recipient stays readable before Send (a clipped <input> hides the tail).
 * Label and field are linked by id: a label wrapping a textarea would take the
 * typed addresses into its own name. */
export function AddressField({
  label,
  value,
  onChange,
  trailing,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Something at the end of the row (the To row's Cc button). */
  trailing?: ReactNode;
}) {
  const id = useId();
  const ref = useRef<HTMLTextAreaElement>(null);
  useFit(ref, value);
  return (
    <div className="compose__row compose__addresses">
      <label className="compose__label" htmlFor={id}>
        {label}
      </label>
      <textarea
        ref={ref}
        id={id}
        className="compose__input compose__address-input"
        rows={1}
        inputMode="email"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\n/g, ' '))}
      />
      {trailing}
    </div>
  );
}
