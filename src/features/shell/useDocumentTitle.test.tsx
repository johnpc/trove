import { renderHook } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { useDocumentTitle } from './useDocumentTitle';

describe('useDocumentTitle', () => {
  it('sets "<page> · Trove" while mounted and restores on unmount', () => {
    document.title = 'before';
    const { unmount } = renderHook(() => useDocumentTitle('Inbox'));
    expect(document.title).toBe('Inbox · Trove');
    unmount();
    expect(document.title).toBe('before');
  });

  it('uses the bare brand for the brand itself and ignores falsy titles', () => {
    document.title = 'x';
    renderHook(() => useDocumentTitle('Trove'));
    expect(document.title).toBe('Trove');
    renderHook(() => useDocumentTitle(null));
    expect(document.title).toBe('Trove');
  });
});
