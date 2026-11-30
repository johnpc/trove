import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { useWideLayout, WIDE_QUERY } from './useWideLayout';

describe('useWideLayout', () => {
  const original = window.matchMedia;
  afterEach(() => {
    window.matchMedia = original;
  });

  it('follows the media query and its changes', () => {
    let matches = false;
    const listeners = new Set<() => void>();
    const fake: MediaQueryList = {
      get matches() {
        return matches;
      },
      media: WIDE_QUERY,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => true,
      addEventListener: ((_: string, fn: () => void) => {
        listeners.add(fn);
      }) as MediaQueryList['addEventListener'],
      removeEventListener: ((_: string, fn: () => void) => {
        listeners.delete(fn);
      }) as MediaQueryList['removeEventListener'],
    };
    window.matchMedia = vi.fn((q: string) => {
      expect(q).toBe(WIDE_QUERY);
      return fake;
    });
    const { result, unmount } = renderHook(() => useWideLayout());
    expect(result.current).toBe(false);
    act(() => {
      matches = true;
      listeners.forEach((fn) => fn());
    });
    expect(result.current).toBe(true);
    unmount();
    expect(listeners.size).toBe(0);
  });

  it('is false where matchMedia does not exist', () => {
    // @ts-expect-error jsdom without matchMedia
    window.matchMedia = undefined;
    const { result } = renderHook(() => useWideLayout());
    expect(result.current).toBe(false);
  });
});
