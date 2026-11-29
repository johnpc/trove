import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useSeenObserver } from './useSeenObserver';

type Entry = { target: Element; isIntersecting: boolean };
let callback: (entries: Entry[], obs: { unobserve: (t: Element) => void }) => void;
const observe = vi.fn();
const unobserve = vi.fn();
const disconnect = vi.fn();
class FakeObserver {
  constructor(cb: typeof callback) {
    callback = cb;
  }
  observe = observe;
  unobserve = unobserve;
  disconnect = disconnect;
}
const row = (id: string) => {
  const el = document.createElement('div');
  el.dataset.messageId = id;
  return el;
};

describe('useSeenObserver', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    vi.clearAllMocks();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('observes rows, reports one after the dwell once the person interacts, disconnects on unmount', () => {
    const onSeen = vi.fn();
    const { result, unmount } = renderHook(() => useSeenObserver(onSeen, 1000));
    const el = row('m1');
    result.current(null);
    result.current(el);
    expect(observe).toHaveBeenCalledWith(el);
    callback([{ target: el, isIntersecting: true }], { unobserve });
    vi.advanceTimersByTime(3000);
    expect(onSeen).not.toHaveBeenCalled();
    window.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(1000);
    expect(onSeen).toHaveBeenCalledWith('m1');
    unmount();
    expect(disconnect).toHaveBeenCalled();
  });

  it('an interaction before the first row is attached still arms the observer', () => {
    const onSeen = vi.fn();
    const { result } = renderHook(() => useSeenObserver(onSeen, 10));
    window.dispatchEvent(new Event('pointermove'));
    const el = row('m2');
    result.current(el);
    callback([{ target: el, isIntersecting: true }], { unobserve });
    vi.advanceTimersByTime(10);
    expect(onSeen).toHaveBeenCalledWith('m2');
  });

  it('is a no-op where IntersectionObserver does not exist', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const { result } = renderHook(() => useSeenObserver(vi.fn()));
    expect(() => result.current(row('m3'))).not.toThrow();
    expect(observe).not.toHaveBeenCalled();
  });
});
