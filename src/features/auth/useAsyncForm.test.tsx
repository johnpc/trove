import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { useAsyncForm } from './useAsyncForm';

describe('useAsyncForm', () => {
  it('tracks busy around the action and clears a previous error', async () => {
    const { result } = renderHook(() => useAsyncForm('fallback'));
    await act(() => result.current.run(() => Promise.reject(new Error('bad'))));
    expect(result.current.error).toBe('bad');
    let release: () => void = () => {};
    const pending = result.current.run(() => new Promise<void>((r) => (release = r)));
    await act(async () => {});
    expect(result.current.busy).toBe(true);
    expect(result.current.error).toBeNull();
    release();
    await act(() => pending);
    expect(result.current.busy).toBe(false);
  });

  it('ignores a second submit while one is in flight', async () => {
    const { result } = renderHook(() => useAsyncForm('fallback'));
    let release: () => void = () => {};
    const first = result.current.run(() => new Promise<void>((r) => (release = r)));
    await act(async () => {});
    const second = vi.fn(async () => {});
    await act(() => result.current.run(second));
    expect(second).not.toHaveBeenCalled();
    release();
    await act(() => first);
  });

  it('uses the fallback message for non-Error throws', async () => {
    const { result } = renderHook(() => useAsyncForm('fallback'));
    await act(() => result.current.run(() => Promise.reject('string')));
    expect(result.current.error).toBe('fallback');
  });
});
