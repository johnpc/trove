import { describe, expect, it } from 'vitest';
import { joinQuote, quoteView, splitQuote, typedPart } from './quoteSplit';

const REPLY =
  'Saturday works.\n\nOn Sun, Nov 29, 2026, 9:05 AM, Mom <mom@family.demo> wrote:\n> Finally got the pictures\n>\n> Love, Mom';

describe('splitQuote', () => {
  it('tells the typed part from the quote, and joins back to the same body', () => {
    const s = splitQuote(REPLY);
    expect(s.typed).toBe('Saturday works.');
    expect(s.quote.startsWith('\n\nOn Sun')).toBe(true);
    expect(joinQuote(s.typed, s.quote)).toBe(REPLY);
  });

  it('handles a fresh reply whose typed part is empty', () => {
    const fresh = '\n\nOn Sun, Mom <m@x> wrote:\n> hi';
    const s = splitQuote(fresh);
    expect(s.typed).toBe('');
    expect(joinQuote(s.typed, s.quote)).toBe(fresh);
  });

  it('leaves a body without a trailing quote whole', () => {
    expect(splitQuote('Just a note.')).toEqual({ typed: 'Just a note.', quote: '' });
    // A header with nothing quoted under it is not a quote.
    expect(splitQuote('On Monday I wrote:')).toEqual({ typed: 'On Monday I wrote:', quote: '' });
    // Writing under the quote (bottom-posting) keeps the whole body editable.
    const below = '\n\nOn Sun, Mom <m@x> wrote:\n> hi\n\nmy answer';
    expect(splitQuote(below)).toEqual({ typed: below, quote: '' });
  });

  it('gives back exactly what was typed under a fixed quote, trailing blank lines too', () => {
    const { quote } = splitQuote(REPLY);
    for (const typed of ['', 'a', 'line one\nline two', 'ends with blank\n\n']) {
      expect(typedPart(joinQuote(typed, quote), quote)).toBe(typed);
    }
    // No quote, or a body that no longer ends with it: the body is all typed.
    expect(typedPart('plain', '')).toBe('plain');
    expect(typedPart('edited away', quote)).toBe('edited away');
  });
});

describe('quoteView', () => {
  it('shows the header, then the lines without their markers', () => {
    const { quote } = splitQuote(REPLY);
    expect(quoteView(quote)).toEqual({
      header: 'On Sun, Nov 29, 2026, 9:05 AM, Mom <mom@family.demo> wrote:',
      lines: ['Finally got the pictures', '', 'Love, Mom'],
    });
  });

  it('keeps a deeper quote one level down', () => {
    expect(quoteView('\nOn x wrote:\n> > older\n> newer').lines).toEqual(['> older', 'newer']);
  });
});
