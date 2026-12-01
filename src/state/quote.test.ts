import { describe, expect, it } from 'vitest';
import { initialQuote, quoteSettled, quoteTransition, type QuoteState } from './quote';

type M = { id: string };
const look = (id: string | null, found?: M, missing = false) => ({ id, found, missing });

describe('quote', () => {
  it('has nothing to wait for without an id', () => {
    const s = quoteTransition<M>(initialQuote, look(null));
    expect(s).toBe(initialQuote);
    expect(quoteSettled(s)).toBe(true);
  });

  it('waits, then finds, and keeps what it found when the cache lets go of it', () => {
    const waiting = quoteTransition<M>(initialQuote, look('m1'));
    expect(waiting).toEqual({ status: 'waiting', id: 'm1' });
    expect(quoteSettled(waiting)).toBe(false);
    // Unchanged input, unchanged state: a render-time update settles at once.
    expect(quoteTransition(waiting, look('m1'))).toBe(waiting);
    const found = quoteTransition(waiting, look('m1', { id: 'm1' }));
    expect(found).toEqual({ status: 'found', id: 'm1', message: { id: 'm1' } });
    // The row left the inbox cache mid-reply: still found. This is the fix.
    expect(quoteTransition(found, look('m1'))).toBe(found);
    expect(quoteTransition(found, look('m1', undefined, true))).toBe(found);
  });

  it('says missing when the fetch comes back empty, and recovers on a retry', () => {
    const missing = quoteTransition<M>(initialQuote, look('m1', undefined, true));
    expect(missing).toEqual({ status: 'missing', id: 'm1' });
    expect(quoteSettled(missing)).toBe(true);
    expect(quoteTransition(missing, look('m1', undefined, true))).toBe(missing);
    expect(quoteTransition(missing, look('m1', { id: 'm1' })).status).toBe('found');
  });

  it('starts over for a different message, and lets go when the id goes', () => {
    const found: QuoteState<M> = { status: 'found', id: 'm1', message: { id: 'm1' } };
    expect(quoteTransition(found, look('m2'))).toEqual({ status: 'waiting', id: 'm2' });
    expect(quoteTransition(found, look(null))).toBe(initialQuote);
  });
});
