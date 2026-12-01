import { describe, it, expect } from 'vitest';
import {
  dragOffset,
  firesOnRelease,
  HANDLE_PX,
  initialSweep,
  progress,
  sweepTransition,
  travelFor,
  frozenCount,
} from './sweep';

describe('sweep machine', () => {
  it('derives travel from the track, never negative', () => {
    expect(travelFor(300)).toBe(300 - HANDLE_PX - 8);
    expect(travelFor(10)).toBe(0);
  });

  it('GRAB starts a drag; MOVE clamps to the track; RELEASE returns to idle', () => {
    const grabbed = sweepTransition(initialSweep, {
      type: 'GRAB',
      x: 10,
      trackWidth: 300,
      count: 3,
    });
    expect(grabbed).toEqual({ status: 'dragging', startX: 10, travel: 236, dx: 0, count: 3 });
    expect(sweepTransition(grabbed, { type: 'MOVE', x: 110 })).toMatchObject({ dx: 100 });
    expect(sweepTransition(grabbed, { type: 'MOVE', x: -50 })).toMatchObject({ dx: 0 });
    expect(sweepTransition(grabbed, { type: 'MOVE', x: 900 })).toMatchObject({ dx: 236 });
    expect(sweepTransition(grabbed, { type: 'RELEASE' })).toEqual(initialSweep);
  });

  it('MOVE without a drag is ignored', () => {
    expect(sweepTransition(initialSweep, { type: 'MOVE', x: 50 })).toBe(initialSweep);
  });

  it('fires only past 85% of the travel, and reports offset + progress', () => {
    const grabbed = sweepTransition(initialSweep, {
      type: 'GRAB',
      x: 0,
      trackWidth: 300,
      count: 3,
    });
    const almost = sweepTransition(grabbed, { type: 'MOVE', x: 200 });
    const past = sweepTransition(grabbed, { type: 'MOVE', x: 236 });
    expect(firesOnRelease(almost)).toBe(false);
    expect(firesOnRelease(past)).toBe(true);
    expect(firesOnRelease(initialSweep)).toBe(false);
    expect(dragOffset(past)).toBe(236);
    expect(dragOffset(initialSweep)).toBe(0);
    expect(progress(almost)).toBeCloseTo(200 / 236);
    expect(progress(initialSweep)).toBe(0);
    const tiny = sweepTransition(initialSweep, { type: 'GRAB', x: 0, trackWidth: 10, count: 3 });
    expect(firesOnRelease(tiny)).toBe(false);
    expect(progress(tiny)).toBe(0);
  });

  it('a drag holds the count it was grabbed with, and lets go of it on release', () => {
    expect(frozenCount(initialSweep)).toBeNull();
    const grabbed = sweepTransition(initialSweep, {
      type: 'GRAB',
      x: 0,
      trackWidth: 300,
      count: 7,
    });
    expect(frozenCount(grabbed)).toBe(7);
    expect(frozenCount(sweepTransition(grabbed, { type: 'MOVE', x: 40 }))).toBe(7);
    expect(frozenCount(sweepTransition(grabbed, { type: 'RELEASE' }))).toBeNull();
  });
});
