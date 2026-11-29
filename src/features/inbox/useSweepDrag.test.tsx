import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import type { KeyboardEvent, PointerEvent } from 'react';
import { useSweepDrag } from './useSweepDrag';

const target = (clientWidth: number) => {
  const el = document.createElement('div');
  Object.defineProperty(el, 'clientWidth', { value: clientWidth });
  return el;
};
const pointer = (clientX: number) => {
  const currentTarget = Object.assign(document.createElement('button'), {
    setPointerCapture: vi.fn(),
  });
  const partial: Partial<PointerEvent<HTMLElement>> = {
    clientX,
    pointerId: 1,
    currentTarget,
  };
  return partial as PointerEvent<HTMLElement>;
};
const key = (k: string) =>
  ({ key: k, preventDefault: vi.fn() }) as Partial<
    KeyboardEvent<HTMLElement>
  > as KeyboardEvent<HTMLElement>;

describe('useSweepDrag', () => {
  it('tracks a drag and fires when released past the threshold', () => {
    const onFire = vi.fn();
    const { result } = renderHook(() => useSweepDrag(onFire, false));
    // 300px track → 236px of travel
    (result.current.trackRef as { current: HTMLDivElement | null }).current = target(
      300,
    ) as HTMLDivElement;
    act(() => result.current.handlers.onPointerDown(pointer(10)));
    act(() => result.current.handlers.onPointerMove(pointer(110)));
    expect(result.current.dx).toBe(100);
    expect(result.current.progress).toBeCloseTo(100 / 236);
    act(() => result.current.handlers.onPointerMove(pointer(900)));
    expect(result.current.dx).toBe(236);
    act(() => result.current.handlers.onPointerUp());
    expect(onFire).toHaveBeenCalledOnce();
    expect(result.current.dx).toBe(0);
  });

  it('springs back without firing on a short drag, and ignores moves with no drag', () => {
    const onFire = vi.fn();
    const { result } = renderHook(() => useSweepDrag(onFire, false));
    (result.current.trackRef as { current: HTMLDivElement | null }).current = target(
      300,
    ) as HTMLDivElement;
    act(() => result.current.handlers.onPointerMove(pointer(50)));
    expect(result.current.dx).toBe(0);
    act(() => result.current.handlers.onPointerDown(pointer(0)));
    act(() => result.current.handlers.onPointerMove(pointer(40)));
    act(() => result.current.handlers.onPointerCancel());
    expect(onFire).not.toHaveBeenCalled();
    act(() => result.current.handlers.onPointerUp());
    expect(result.current.dx).toBe(0);
  });

  it('does nothing while disabled; Enter/Space fire when enabled', () => {
    const onFire = vi.fn();
    const { result, rerender } = renderHook(({ d }) => useSweepDrag(onFire, d), {
      initialProps: { d: true },
    });
    act(() => result.current.handlers.onPointerDown(pointer(0)));
    act(() => result.current.handlers.onPointerMove(pointer(300)));
    expect(result.current.dx).toBe(0);
    act(() => result.current.handlers.onKeyDown(key('Enter')));
    expect(onFire).not.toHaveBeenCalled();
    rerender({ d: false });
    act(() => result.current.handlers.onKeyDown(key(' ')));
    act(() => result.current.handlers.onKeyDown(key('a')));
    expect(onFire).toHaveBeenCalledTimes(1);
  });
});
