import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { AddressChip } from './AddressChip';
import { useFit } from './useFitField';
import { chipsOf, keyAction, lineOf, splitTyped } from './addressChips';

/** A To / Cc line, Mail's: the people already named sit as chips, the one
 * being typed is text; a comma or Enter makes a chip, Backspace on an empty
 * field takes the last one back to edit, × removes one. The draft holds the
 * line as one string throughout; only the text being typed is this field's own.
 * Label and field are linked by id. */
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
  const [typing, setTyping] = useState('');
  const chips = chipsOf(value, typing);
  useFit(ref, typing);
  const type = (text: string) => {
    const { committed, typing: rest } = splitTyped(text.replace(/\n/g, ' '));
    setTyping(rest);
    onChange(lineOf(committed ? [...chips, committed] : chips, rest));
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const next = keyAction(e.key, typing, chips);
    if (!next) return;
    e.preventDefault();
    setTyping(next.typing);
  };
  return (
    <div
      className="compose__row compose__addresses"
      data-testid={`compose-field-${label}`}
      data-value={value}
    >
      <label className="compose__label" htmlFor={id}>
        {label}
      </label>
      {/* The field collapses to a sliver when empty (see compose.css), so the
          row itself is the target: a tap anywhere in it starts typing. */}
      <div
        className="compose__chips"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) ref.current?.focus();
        }}
      >
        {chips.map((entry, i) => (
          <AddressChip
            key={`${entry}-${i}`}
            entry={entry}
            onRemove={() =>
              onChange(
                lineOf(
                  chips.filter((_, j) => j !== i),
                  typing,
                ),
              )
            }
          />
        ))}
        <textarea
          ref={ref}
          id={id}
          className="compose__input compose__address-input"
          rows={1}
          inputMode="email"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder=" "

          value={typing}
          onChange={(e) => type(e.target.value)}
          onKeyDown={onKey}
          onBlur={() => typing.includes('@') && setTyping('')}
        />
      </div>
      {trailing}
    </div>
  );
}
