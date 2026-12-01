import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { onScreenPage, usePresence } from './usePresence';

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

  it('ignores interaction while its page is not the one in front', () => {
    const onPresent = vi.fn();
    let shown = false;
    const { unmount } = renderHook(() => usePresence(onPresent, () => shown));
    // A scroll on the Archive, with this inbox hidden behind it.
    window.dispatchEvent(new Event('scroll'));
    expect(onPresent).not.toHaveBeenCalled();
    shown = true;
    window.dispatchEvent(new Event('scroll'));
    expect(onPresent).toHaveBeenCalledTimes(1);
    unmount();
  });
});

describe('onScreenPage', () => {
  it('knows a hidden Ionic page from the one in front', () => {
    const page = document.createElement('div');
    page.className = 'ion-page';
    const row = document.createElement('div');
    page.appendChild(row);
    expect(onScreenPage(row)).toBe(true);
    page.classList.add('ion-page-hidden');
    expect(onScreenPage(row)).toBe(false);
    page.className = 'ion-page ion-page-invisible';
    expect(onScreenPage(row)).toBe(false);
    // No row yet, or a row outside any page: nothing to say it is hidden.
    expect(onScreenPage(null)).toBe(true);
    expect(onScreenPage(document.createElement('div'))).toBe(true);
  });
});
