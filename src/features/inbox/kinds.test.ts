import { describe, it, expect } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { asKind, ofKind } from './kinds';

describe('kinds', () => {
  const fresh = makeMessage({ id: 'a', read: false, kept: false });
  const read = makeMessage({ id: 'b', read: true, kept: false });
  const kept = makeMessage({ id: 'c', read: true, kept: true });
  const list = [fresh, read, kept];

  it('narrows the list the way the filter button says', () => {
    expect(ofKind(list, 'all', new Set())).toBe(list);
    expect(ofKind(list, 'unread', new Set()).map((m) => m.id)).toEqual(['a']);
    expect(ofKind(list, 'kept', new Set()).map((m) => m.id)).toEqual(['c']);
    // Seen is this session's mark, and never a kept row (the sweep's own rule).
    expect(ofKind(list, 'seen', new Set(['b', 'c'])).map((m) => m.id)).toEqual(['b']);
  });

  it('reads a kind off the URL, falling back to all', () => {
    expect(asKind('unread')).toBe('unread');
    expect(asKind('nope')).toBe('all');
    expect(asKind(null)).toBe('all');
  });
});
