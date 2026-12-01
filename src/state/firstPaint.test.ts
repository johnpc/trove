import { describe, expect, it } from 'vitest';
import { FIRST_PAINT_ROWS, rowsToPaint } from './firstPaint';

describe('firstPaint', () => {
  it('paints a screenful on the way in, and everything once arrived', () => {
    expect(rowsToPaint(233, 'entering')).toBe(FIRST_PAINT_ROWS);
    expect(rowsToPaint(233, 'arrived')).toBe(233);
  });

  it('never cuts a short list', () => {
    expect(rowsToPaint(14, 'entering')).toBe(14);
    expect(rowsToPaint(0, 'entering')).toBe(0);
  });
});
