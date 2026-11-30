import { describe, it, expect } from 'vitest';
import { initialNuke, nukeTransition, type NukeEvent, type NukeState } from './nuke';

const run = (events: NukeEvent[], from: NukeState = initialNuke) =>
  events.reduce(nukeTransition, from);

describe('nuke machine', () => {
  it('picks a preset or a date, then asks, confirms, runs and finishes', () => {
    const s = run([
      { type: 'PRESET', preset: 'date' },
      { type: 'DATE', date: '2026-11-23' },
      { type: 'ASK' },
      { type: 'CONFIRM' },
      { type: 'DONE', archived: 3 },
    ]);
    expect(s).toEqual({ status: 'done', preset: 'date', date: '2026-11-23', archived: 3 });
  });

  it('CANCEL returns to picking with the choice intact; CONFIRM only from confirming', () => {
    const asked = run([{ type: 'PRESET', preset: 'month' }, { type: 'ASK' }]);
    expect(nukeTransition(asked, { type: 'CANCEL' })).toEqual({
      status: 'picking',
      preset: 'month',
      date: null,
    });
    expect(nukeTransition(initialNuke, { type: 'CONFIRM' })).toBe(initialNuke);
  });

  it('ignores edits while running and records a failure', () => {
    const running = run([{ type: 'ASK' }, { type: 'CONFIRM' }]);
    expect(nukeTransition(running, { type: 'PRESET', preset: 'day' })).toBe(running);
    expect(nukeTransition(running, { type: 'DATE', date: 'x' })).toBe(running);
    expect(nukeTransition(running, { type: 'ASK' })).toBe(running);
    expect(nukeTransition(running, { type: 'FAILED', error: 'boom' })).toMatchObject({
      status: 'failed',
      error: 'boom',
    });
    expect(nukeTransition(initialNuke, { type: 'DONE', archived: 1 })).toBe(initialNuke);
    expect(nukeTransition(initialNuke, { type: 'FAILED', error: 'x' })).toBe(initialNuke);
    expect(nukeTransition(initialNuke, { type: 'CANCEL' })).toBe(initialNuke);
  });

  it('RESET (Undo) reopens the clean-up only from done', () => {
    const done = run([{ type: 'ASK' }, { type: 'CONFIRM' }, { type: 'DONE', archived: 2 }]);
    expect(nukeTransition(done, { type: 'RESET' })).toEqual(initialNuke);
    expect(nukeTransition(initialNuke, { type: 'RESET' })).toBe(initialNuke);
  });

  it('a new choice after a run starts over', () => {
    const done = run([{ type: 'ASK' }, { type: 'CONFIRM' }, { type: 'DONE', archived: 2 }]);
    expect(nukeTransition(done, { type: 'PRESET', preset: 'day' })).toEqual({
      status: 'picking',
      preset: 'day',
      date: null,
    });
  });
});
