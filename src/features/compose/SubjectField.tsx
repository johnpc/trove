import { useId } from 'react';

/** Mail's Subject line: the label at the left, the field beside it. It grows
 * with a long subject the way To and Cc do — a one-line box clipped the tail. */
export function SubjectField({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const id = useId();
  return (
    <div className="compose__row">
      <label className="compose__label" htmlFor={id}>
        Subject
      </label>
      <textarea
        id={id}
        className="compose__input compose__grow"
        rows={1}
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\n/g, ' '))}
      />
    </div>
  );
}
