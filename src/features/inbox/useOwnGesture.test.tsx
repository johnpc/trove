import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useOwnGesture } from './useOwnGesture';

describe('useOwnGesture', () => {
  it('keeps mousedown/touchstart from reaching ancestors, and tolerates null', () => {
    const parent = document.createElement('div');
    const handle = document.createElement('button');
    parent.appendChild(handle);
    const seen = vi.fn();
    parent.addEventListener('mousedown', seen);
    parent.addEventListener('touchstart', seen);
    const { result } = renderHook(() => useOwnGesture());
    result.current(null);
    result.current(handle);
    handle.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    handle.dispatchEvent(new Event('touchstart', { bubbles: true }));
    expect(seen).not.toHaveBeenCalled();
    handle.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
});
