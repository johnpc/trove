import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const enter = vi.hoisted(() => ({ fire: () => {} }));
vi.mock('@ionic/react', () => ({
  useIonViewDidEnter: (cb: () => void) => {
    enter.fire = cb;
  },
}));
import { FIRST_PAINT_ROWS } from '../../state/firstPaint';
import { useFirstPaint } from './useFirstPaint';

describe('useFirstPaint', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('paints a screenful while entering and everything when Ionic says it arrived', () => {
    const { result } = renderHook(() => useFirstPaint(233));
    expect(result.current).toBe(FIRST_PAINT_ROWS);
    act(() => enter.fire());
    expect(result.current).toBe(233);
  });

  it('paints everything anyway if no arrival is ever reported', () => {
    const { result } = renderHook(() => useFirstPaint(233));
    act(() => vi.advanceTimersByTime(700));
    expect(result.current).toBe(233);
  });

  it('follows the list as it grows once arrived', () => {
    const { result, rerender } = renderHook(({ n }) => useFirstPaint(n), {
      initialProps: { n: 10 },
    });
    expect(result.current).toBe(10);
    act(() => enter.fire());
    rerender({ n: 300 });
    expect(result.current).toBe(300);
  });
});
