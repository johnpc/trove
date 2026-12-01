import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { AddressField } from './AddressField';

function Harness({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial);
  return <AddressField label="To" value={value} onChange={setValue} />;
}
const line = () => screen.getByTestId('compose-field-To').getAttribute('data-value');

describe('AddressField', () => {
  it('shows complete entries as chips and keeps the line as one string', () => {
    render(<Harness initial="Ann <ann@c.org>, bob@y.io" />);
    expect(screen.getAllByTestId('compose-chip').map((c) => c.textContent)).toEqual([
      'Ann×',
      'bob@y.io×',
    ]);
    const field = screen.getByLabelText('To');
    fireEvent.change(field, { target: { value: 'da' } });
    expect(line()).toBe('Ann <ann@c.org>, bob@y.io, da');
    expect(screen.getAllByTestId('compose-chip')).toHaveLength(2);
    // A comma commits what came before it.
    fireEvent.change(field, { target: { value: 'dana@x.io, e' } });
    expect(line()).toBe('Ann <ann@c.org>, bob@y.io, dana@x.io, e');
    expect(screen.getAllByTestId('compose-chip')).toHaveLength(3);
  });

  it('Enter commits, Backspace on an empty field edits the last chip, × removes one, blur commits', () => {
    render(<Harness initial="a@b.co" />);
    const field = screen.getByLabelText('To');
    fireEvent.change(field, { target: { value: 'c@d.co' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(screen.getAllByTestId('compose-chip')).toHaveLength(2);
    expect(field).toHaveValue('');
    fireEvent.keyDown(field, { key: 'Backspace' });
    expect(field).toHaveValue('c@d.co');
    expect(screen.getAllByTestId('compose-chip')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Remove a@b.co' }));
    expect(line()).toBe('c@d.co');
    fireEvent.blur(field);
    expect(field).toHaveValue('');
    expect(screen.getAllByTestId('compose-chip')).toHaveLength(1);
  });
});
