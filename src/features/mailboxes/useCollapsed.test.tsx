import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useCollapsed } from './useCollapsed';

describe('useCollapsed', () => {
  beforeEach(() => localStorage.clear());

  it('starts from what this device remembers and writes every change back', () => {
    localStorage.setItem('trove.collapsedMailboxes', JSON.stringify(['mb2']));
    const { result } = renderHook(() => useCollapsed());
    expect(result.current.collapsed('mb2')).toBe(true);
    expect(result.current.collapsed('mb1')).toBe(false);
    act(() => result.current.toggle('mb1'));
    expect(result.current.collapsed('mb1')).toBe(true);
    expect(JSON.parse(localStorage.getItem('trove.collapsedMailboxes') ?? '[]')).toEqual([
      'mb2',
      'mb1',
    ]);
    act(() => result.current.toggle('mb2'));
    expect(result.current.collapsed('mb2')).toBe(false);
    expect(JSON.parse(localStorage.getItem('trove.collapsedMailboxes') ?? '[]')).toEqual(['mb1']);
  });
});
