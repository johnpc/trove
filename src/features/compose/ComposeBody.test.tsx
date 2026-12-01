import { createRef, useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ComposeBody } from './ComposeBody';

const QUOTE =
  '\n\nOn Sun, Nov 29, 2026, Mom <mom@family.demo> wrote:\n> Finally got the pictures\n>\n> Love, Mom';

describe('ComposeBody', () => {
  it('types above the quote and shows the quote as a quote, not as markers', () => {
    const onChange = vi.fn();
    render(<ComposeBody value={QUOTE} onChange={onChange} fieldRef={createRef()} />);
    const field = screen.getByTestId('compose-body') as HTMLTextAreaElement;
    expect(field.value).toBe('');
    expect(field).toHaveAttribute('placeholder', 'Message');
    const quote = screen.getByTestId('compose-quote');
    expect(quote).toHaveTextContent('Mom <mom@family.demo> wrote:');
    expect(quote).toHaveTextContent('Finally got the pictures');
    // No line of the quote starts with a marker any more.
    for (const line of quote.querySelectorAll('blockquote p'))
      expect(line.textContent).not.toMatch(/^>/);
    fireEvent.change(field, { target: { value: 'Saturday works.' } });
    // One body is stored: what was typed, then the quote, byte for byte.
    expect(onChange).toHaveBeenCalledWith(`Saturday works.${QUOTE}`);
  });

  it('keeps blank lines typed at the end of the field', () => {
    function Live() {
      const [body, setBody] = useState(QUOTE);
      return <ComposeBody value={body} onChange={setBody} fieldRef={createRef()} />;
    }
    render(<Live />);
    const field = screen.getByTestId('compose-body') as HTMLTextAreaElement;
    fireEvent.change(field, { target: { value: 'hi\n\n' } });
    // A fresh split would read those blank lines as the quote's and drop them.
    expect(field.value).toBe('hi\n\n');
  });

  it('folds the quote back into the field to edit it', () => {
    render(<ComposeBody value={`hi${QUOTE}`} onChange={vi.fn()} fieldRef={createRef()} />);
    fireEvent.click(screen.getByTestId('compose-quote-edit'));
    expect(screen.queryByTestId('compose-quote')).toBeNull();
    expect((screen.getByTestId('compose-body') as HTMLTextAreaElement).value).toBe(`hi${QUOTE}`);
  });

  it('is a plain field for a message with no quote', () => {
    render(<ComposeBody value="Just a note" onChange={vi.fn()} fieldRef={createRef()} />);
    expect(screen.queryByTestId('compose-quote')).toBeNull();
    expect((screen.getByTestId('compose-body') as HTMLTextAreaElement).value).toBe('Just a note');
  });
});
