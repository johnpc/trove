import { describe, it, expect } from 'vitest';
import { initialSeen, seenTransition } from './seen';

describe('seen machine', () => {
  it('marks, un-sees and resets without mutating the previous set', () => {
    const a = seenTransition(initialSeen, { type: 'MARK', id: '1' });
    expect([...a]).toEqual(['1']);
    expect(initialSeen.size).toBe(0);
    expect(seenTransition(a, { type: 'MARK', id: '1' })).toBe(a); // no-op keeps identity
    const b = seenTransition(a, { type: 'MARK', id: '2' });
    const c = seenTransition(b, { type: 'UNSEE', ids: ['1', 'zzz'] });
    expect([...c]).toEqual(['2']);
    expect(seenTransition(c, { type: 'UNSEE', ids: ['nope'] })).toBe(c);
    expect(seenTransition(c, { type: 'RESET' }).size).toBe(0);
  });
});
