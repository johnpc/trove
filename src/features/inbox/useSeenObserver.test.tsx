import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createSeenObserver, useSeenObserver } from './useSeenObserver';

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

  it('reports a row after it dwells on screen, once, then releases it', () => {
    const onSeen = vi.fn();
    const { result } = renderHook(() => useSeenObserver(onSeen, 1000));
    const el = row('m1');
    result.current(el);
    expect(observe).toHaveBeenCalledWith(el);
    callback([{ target: el, isIntersecting: true }], { unobserve });
    vi.advanceTimersByTime(999);
    expect(onSeen).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onSeen).toHaveBeenCalledWith('m1');
    expect(unobserve).toHaveBeenCalledWith(el);
  });

  it('cancels the dwell when the row scrolls away early', () => {
    const onSeen = vi.fn();
    const rows = new Map();
    createSeenObserver(onSeen, 1000, rows);
    const el = row('m2');
    callback([{ target: el, isIntersecting: true }], { unobserve });
    expect(rows.get(el).state).toEqual({ status: 'dwelling' });
    vi.advanceTimersByTime(500);
    callback([{ target: el, isIntersecting: false }], { unobserve });
    vi.advanceTimersByTime(1000);
    expect(onSeen).not.toHaveBeenCalled();
    expect(rows.get(el)).toEqual({ state: { status: 'unseen' } });
  });

  it('ignores rows without an id and null refs, and disconnects on unmount', () => {
    const onSeen = vi.fn();
    const { result, unmount } = renderHook(() => useSeenObserver(onSeen, 10));
    result.current(null);
    const bare = document.createElement('div');
    result.current(bare);
    callback([{ target: bare, isIntersecting: true }], { unobserve });
    vi.advanceTimersByTime(10);
    expect(onSeen).not.toHaveBeenCalled();
    unmount();
    expect(disconnect).toHaveBeenCalled();
  });

  it('is a no-op where IntersectionObserver does not exist', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const { result } = renderHook(() => useSeenObserver(vi.fn()));
    expect(() => result.current(row('m3'))).not.toThrow();
    expect(observe).not.toHaveBeenCalled();
  });
});
