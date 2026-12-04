import { describe, expect, it } from 'vitest';
import { screenFraction } from './seenLedger';

describe('screenFraction', () => {
  it('places a row from 0 (top) to 1 (bottom), clamped, and 0 when the root is unknown', () => {
    expect(screenFraction(400, 0, 800)).toBe(0.5);
    expect(screenFraction(-50, 0, 800)).toBe(0);
    expect(screenFraction(900, 100, 400)).toBe(1);
    expect(screenFraction(300, 0, 0)).toBe(0);
  });
});
