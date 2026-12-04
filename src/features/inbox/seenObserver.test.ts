import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createSeenObserver } from './seenObserver';

type Entry = {
  target: Element;
  isIntersecting: boolean;
  boundingClientRect?: { top: number };
  rootBounds?: { top: number; height: number };
};
let callback: (entries: Entry[], obs: { unobserve: (t: Element) => void }) => void;
const unobserve = vi.fn();
const disconnect = vi.fn();
class FakeObserver {
  constructor(cb: typeof callback) {
    callback = cb;
  }
  observe = vi.fn();
  unobserve = unobserve;
  disconnect = disconnect;
}
const row = (id: string) => {
  const el = document.createElement('div');
  el.dataset.messageId = id;
  return el;
};

describe('createSeenObserver', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    vi.clearAllMocks();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('rows visible BEFORE the person shows up start dwelling when armed', () => {
    const onSeen = vi.fn(() => true);
    const s = createSeenObserver(onSeen, 1000);
    const el = row('m1');
    callback([{ target: el, isIntersecting: true }], { unobserve });
    vi.advanceTimersByTime(5000);
    expect(onSeen).not.toHaveBeenCalled();
    s.arm();
    vi.advanceTimersByTime(999);
    expect(onSeen).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onSeen).toHaveBeenCalledWith('m1');
    expect(unobserve).toHaveBeenCalledWith(el);
    s.arm(); // idempotent
  });

  it('once armed, a row that leaves early is not seen; rows without ids are ignored', () => {
    const onSeen = vi.fn(() => true);
    const s = createSeenObserver(onSeen, 1000);
    s.arm();
    const el = row('m2');
    callback([{ target: el, isIntersecting: true }], { unobserve });
    vi.advanceTimersByTime(500);
    callback([{ target: el, isIntersecting: false }], { unobserve });
    vi.advanceTimersByTime(1000);
    expect(onSeen).not.toHaveBeenCalled();
    const bare = document.createElement('div');
    callback([{ target: bare, isIntersecting: true }], { unobserve });
    vi.advanceTimersByTime(1000);
    expect(onSeen).not.toHaveBeenCalled();
    s.dispose();
    expect(disconnect).toHaveBeenCalled();
  });

  it('a mark the session refuses leaves the row observed, to dwell again after it leaves and returns', () => {
    const accept = { now: false };
    const onSeen = vi.fn(() => accept.now);
    const onLeft = vi.fn();
    const s = createSeenObserver(onSeen, 1000, onLeft);
    s.arm();
    const el = row('m3');
    callback([{ target: el, isIntersecting: true }], { unobserve });
    vi.advanceTimersByTime(1000);
    expect(onSeen).toHaveBeenCalledTimes(1);
    expect(unobserve).not.toHaveBeenCalled();
    // Still on screen: nothing re-arms by itself.
    vi.advanceTimersByTime(5000);
    expect(onSeen).toHaveBeenCalledTimes(1);
    // It leaves (the session is told), comes back, and this time the mark takes.
    callback([{ target: el, isIntersecting: false }], { unobserve });
    expect(onLeft).toHaveBeenCalledWith('m3');
    accept.now = true;
    callback([{ target: el, isIntersecting: true }], { unobserve });
    vi.advanceTimersByTime(1000);
    expect(onSeen).toHaveBeenCalledTimes(2);
    expect(unobserve).toHaveBeenCalledWith(el);
  });

  it('a screen that turns at once goes top-down: lower rows wait up to the wave', () => {
    const onSeen = vi.fn(() => true);
    const s = createSeenObserver(onSeen, 0, () => undefined, 200);
    s.arm();
    const root = { top: 0, height: 800 };
    const top = row('top');
    const bottom = row('bottom');
    callback(
      [
        {
          target: bottom,
          isIntersecting: true,
          boundingClientRect: { top: 800 },
          rootBounds: root,
        },
        { target: top, isIntersecting: true, boundingClientRect: { top: 0 }, rootBounds: root },
      ],
      { unobserve },
    );
    vi.advanceTimersByTime(0);
    expect(onSeen.mock.calls).toEqual([['top']]);
    vi.advanceTimersByTime(199);
    expect(onSeen).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1);
    expect(onSeen.mock.calls).toEqual([['top'], ['bottom']]);
  });
});
