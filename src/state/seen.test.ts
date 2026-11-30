import { describe, it, expect } from 'vitest';
import { accepts, initialSeen, seenTransition, type SeenEvent, type SeenState } from './seen';

const after = (events: SeenEvent[], from: SeenState = initialSeen) =>
  events.reduce(seenTransition, from);

describe('seen machine', () => {
  it('marks, un-sees and resets without mutating the previous set', () => {
    const one = seenTransition(initialSeen, { type: 'MARK', id: 'a' });
    expect([...one.seen]).toEqual(['a']);
    expect(initialSeen.seen.size).toBe(0);
    expect(seenTransition(one, { type: 'MARK', id: 'a' })).toBe(one);
    const none = seenTransition(one, { type: 'UNSEE', ids: ['a', 'zzz'] });
    expect(none.seen.size).toBe(0);
    expect(after([{ type: 'RESET' }], one)).toBe(initialSeen);
  });

  it('while held, marks are deferred — not dropped — and fold in on release', () => {
    const held = after([{ type: 'MARK', id: 'a' }, { type: 'HOLD' }, { type: 'MARK', id: 'b' }]);
    expect([...held.seen]).toEqual(['a']);
    expect([...held.deferred]).toEqual(['b']);
    expect(accepts(held, 'b')).toBe(false);
    const released = seenTransition(held, { type: 'RELEASE' });
    expect([...released.seen].sort()).toEqual(['a', 'b']);
    expect(released.deferred.size).toBe(0);
    expect(seenTransition(released, { type: 'RELEASE' })).toBe(released);
  });

  it('an un-seen row stays unseen until it leaves the screen, then may count again', () => {
    const back = after([
      { type: 'MARK', id: 'a' },
      { type: 'UNSEE', ids: ['a'] },
    ]);
    expect(back.seen.has('a')).toBe(false);
    expect(accepts(back, 'a')).toBe(false);
    // The remounted row dwells again: ignored.
    expect(seenTransition(back, { type: 'MARK', id: 'a' })).toBe(back);
    const left = seenTransition(back, { type: 'LEFT', id: 'a' });
    expect(accepts(left, 'a')).toBe(true);
    expect(seenTransition(left, { type: 'MARK', id: 'a' }).seen.has('a')).toBe(true);
    expect(seenTransition(left, { type: 'LEFT', id: 'a' })).toBe(left);
  });

  it('un-seeing a deferred mark drops it from the deferred set too', () => {
    const s = after([{ type: 'HOLD' }, { type: 'MARK', id: 'a' }, { type: 'UNSEE', ids: ['a'] }]);
    expect(s.deferred.size).toBe(0);
    expect(seenTransition(s, { type: 'RELEASE' }).seen.size).toBe(0);
  });
});
