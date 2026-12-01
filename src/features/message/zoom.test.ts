import { describe, expect, it } from 'vitest';
import { MAX_SCALE, distance, pinchZoom, toggleZoom } from './zoom';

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
