import { describe, expect, it } from 'vitest';
import { pool } from './pool';

describe('pool', () => {
  it('runs at most `limit` at once and keeps item order', async () => {
    let running = 0;
    let peak = 0;
    const out = await pool([30, 10, 20, 5], 2, async (ms) => {
      running += 1;
      peak = Math.max(peak, running);
      await new Promise((r) => setTimeout(r, ms));
      running -= 1;
      return ms * 2;
    });
    expect(out).toEqual([60, 20, 40, 10]);
    expect(peak).toBe(2);
  });

  it('is fine with nothing to do', async () => {
    expect(await pool([], 3, async (x: number) => x)).toEqual([]);
  });
});
