import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { getSeen, markSeen, resetSeen, unsee, useSeen } from './seenSession';

describe('seenSession', () => {
  beforeEach(() => resetSeen());
  it('is a shared in-memory set that components observe', () => {
    const { result } = renderHook(() => useSeen());
    expect(result.current.size).toBe(0);
    act(() => markSeen('a'));
    act(() => markSeen('b'));
    expect([...result.current]).toEqual(['a', 'b']);
    act(() => unsee(['a']));
    expect([...result.current]).toEqual(['b']);
    expect(getSeen()).toBe(result.current);
  });
  it('ignores no-op events (no re-render churn)', () => {
    act(() => markSeen('a'));
    const before = getSeen();
    act(() => markSeen('a'));
    act(() => unsee(['zzz']));
    expect(getSeen()).toBe(before);
  });
});
