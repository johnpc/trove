import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { RAIL_QUERY, useRailLayout, useWideLayout, WIDE_QUERY } from './useWideLayout';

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

  it('the sidebar and the split arrive together: one breakpoint, two names', () => {
    expect(WIDE_QUERY).toBe(RAIL_QUERY);
    window.matchMedia = vi.fn((q: string) => ({
      matches: q === RAIL_QUERY,
      media: q,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => true,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    expect(renderHook(() => useRailLayout()).result.current).toBe(true);
    expect(renderHook(() => useWideLayout()).result.current).toBe(true);
  });

  it('is false where matchMedia does not exist', () => {
    // @ts-expect-error jsdom without matchMedia
    window.matchMedia = undefined;
    const { result } = renderHook(() => useWideLayout());
    expect(result.current).toBe(false);
  });
});
