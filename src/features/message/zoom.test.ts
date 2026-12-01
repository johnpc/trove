import { describe, expect, it } from 'vitest';
import { MAX_SCALE, MIN_FIT, distance, fitScale, overflows, pinchZoom, toggleZoom } from './zoom';

describe('zoom', () => {
  it('measures a pinch', () => {
    expect(distance({ clientX: 0, clientY: 0 }, { clientX: 3, clientY: 4 })).toBe(5);
  });

  it('scales with the pinch, clamped between fit and the ceiling', () => {
    expect(pinchZoom(1, 100, 200, 1)).toBe(2);
    expect(pinchZoom(2, 100, 50, 1)).toBe(1);
    expect(pinchZoom(1, 100, 10, 1)).toBe(1);
    expect(pinchZoom(1, 100, 1000, 1)).toBe(MAX_SCALE);
    // A 600px mail fitted to half size may zoom to 6×: 3× on screen.
    expect(pinchZoom(1, 100, 1000, 0.5)).toBe(6);
    expect(pinchZoom(1, 0, 50, 1)).toBe(1);
  });

  it('double-tap toggles fit and natural size', () => {
    expect(toggleZoom(1, 0.5)).toBe(2);
    expect(toggleZoom(2, 0.5)).toBe(1);
    expect(toggleZoom(1, 1)).toBe(2);
    expect(toggleZoom(1.5, 1)).toBe(1);
  });
});

describe('fitScale', () => {
  it('leaves what fits alone and shrinks what does not', () => {
    expect(fitScale(361, 361)).toBe(1);
    expect(fitScale(300, 361)).toBe(1);
    expect(fitScale(600, 361)).toBeCloseTo(361 / 600, 5);
  });

  it('never shrinks past the floor, and says 1 until both widths are known', () => {
    expect(fitScale(4000, 361)).toBe(MIN_FIT);
    expect(fitScale(0, 361)).toBe(1);
    expect(fitScale(600, 0)).toBe(1);
    expect(fitScale(Number.NaN, 361)).toBe(1);
  });

  it('says when a body is still wider than its room at the scale in hand', () => {
    expect(overflows(600, 361, 361 / 600)).toBe(false);
    // Floored: 4000 × 0.45 is 1800 in 361 of room, so there is panning to do.
    expect(overflows(4000, 361, MIN_FIT)).toBe(true);
    expect(overflows(300, 361, 1)).toBe(false);
    expect(overflows(0, 361, 1)).toBe(false);
  });
});
