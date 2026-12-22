import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDebounced } from './useDebounced';

describe('useDebounced', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('follows the value once it has held still', () => {
    const { result, rerender } = renderHook(({ v }) => useDebounced(v, 400), {
      initialProps: { v: 'g' },
    });
    expect(result.current).toBe('g');
    rerender({ v: 'gr' });
    rerender({ v: 'gra' });
    act(() => vi.advanceTimersByTime(300));
    expect(result.current).toBe('g');
    act(() => vi.advanceTimersByTime(100));
    expect(result.current).toBe('gra');
  });
});
