import { useEffect, useId, useRef } from 'react';

/** Grow to fit the lines: `field-sizing: content` where the browser has it,
 * this where it does not (older WebKit — iOS is the product's first platform). */
function fit(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight}px`;
}

/** A To / Cc line: a one-line field that grows as the list wraps, so every
 * recipient stays readable before Send (a clipped <input> hides the tail).
 * Label and field are linked by id: a label wrapping a textarea would take the
 * typed addresses into its own name. */
export function AddressField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => fit(ref.current), [value]);
  return (
    <div className="auth__field compose__addresses">
      <label className="auth__label" htmlFor={id}>
        {label}
      </label>
      <textarea
        ref={ref}
        id={id}
        className="auth__input compose__address-input"
        rows={1}
        inputMode="email"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\n/g, ' '))}
      />
    </div>
  );
}
