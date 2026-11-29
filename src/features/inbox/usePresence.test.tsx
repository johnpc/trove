import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { usePresence } from './usePresence';

describe('usePresence', () => {
  it('fires once on the first interaction and never again', () => {
    const onPresent = vi.fn();
    const { unmount } = renderHook(() => usePresence(onPresent));
    expect(onPresent).not.toHaveBeenCalled();
    window.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('pointermove'));
    expect(onPresent).toHaveBeenCalledTimes(1);
    unmount();
    window.dispatchEvent(new Event('wheel'));
    expect(onPresent).toHaveBeenCalledTimes(1);
  });

  it('any of pointer, touch, wheel or key counts', () => {
    for (const type of ['pointerdown', 'touchstart', 'wheel', 'keydown']) {
      const onPresent = vi.fn();
      const { unmount } = renderHook(() => usePresence(onPresent));
      window.dispatchEvent(new Event(type));
      expect(onPresent).toHaveBeenCalledTimes(1);
      unmount();
    }
  });
});
