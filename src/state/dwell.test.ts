import { describe, it, expect } from 'vitest';
import { dwellTransition, initialDwell, type DwellEvent, type DwellState } from './dwell';

describe('dwell machine', () => {
  it('ENTER starts dwelling, LEAVE resets, TIMEOUT while dwelling marks seen', () => {
    const dwelling = dwellTransition(initialDwell, { type: 'ENTER' });
    expect(dwelling).toEqual({ status: 'dwelling' });
    expect(dwellTransition(dwelling, { type: 'LEAVE' })).toEqual(initialDwell);
    expect(dwellTransition(dwelling, { type: 'TIMEOUT' })).toEqual({ status: 'seen' });
  });

  it('a stale TIMEOUT while unseen does nothing', () => {
    expect(dwellTransition(initialDwell, { type: 'TIMEOUT' })).toBe(initialDwell);
  });

  it('seen is terminal', () => {
    const seen: DwellState = { status: 'seen' };
    const events: DwellEvent[] = [{ type: 'ENTER' }, { type: 'LEAVE' }, { type: 'TIMEOUT' }];
    for (const e of events) expect(dwellTransition(seen, e)).toBe(seen);
  });
});
