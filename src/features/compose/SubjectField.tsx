import { useId } from 'react';

/** Mail's Subject line: the label at the left, the field beside it. */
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
      <input
        id={id}
        className="compose__input"
        type="text"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
