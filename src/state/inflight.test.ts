import { describe, expect, it } from 'vitest';
import { noneInFlight, settled, started } from './inflight';

describe('inflight', () => {
  it('tracks every key that is running, not just the last', () => {
    const a = started(noneInFlight, 'a');
    const ab = started(a, 'b');
    expect([...ab].sort()).toEqual(['a', 'b']);
    expect([...settled(ab, 'a')]).toEqual(['b']);
  });

  it('ignores a second start and an unknown settle, keeping the same set', () => {
    const a = started(noneInFlight, 'a');
    expect(started(a, 'a')).toBe(a);
    expect(settled(a, 'zz')).toBe(a);
    expect(settled(noneInFlight, 'a')).toBe(noneInFlight);
  });
});
