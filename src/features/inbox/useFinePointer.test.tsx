import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { useFinePointer } from './useFinePointer';

type Listener = (e: { matches: boolean }) => void;

describe('useFinePointer', () => {
  it('reflects the media query and follows changes', () => {
    const listeners = new Set<Listener>();
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: (_: string, l: Listener) => listeners.add(l),
      removeEventListener: (_: string, l: Listener) => listeners.delete(l),
    });
    const { result, unmount } = renderHook(() => useFinePointer());
    expect(result.current).toBe(true);
    act(() => listeners.forEach((l) => l({ matches: false })));
    expect(result.current).toBe(false);
    unmount();
    expect(listeners.size).toBe(0);
  });
});
