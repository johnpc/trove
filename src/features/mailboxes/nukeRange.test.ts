import { describe, it, expect } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import {
  nukeButtonLabel,
  nukeCutoff,
  nukeDoneLabel,
  nukePreview,
  nukeSummary,
  splitByNuke,
} from './nukeRange';

describe('nukeRange', () => {
  const now = new Date('2026-11-30T12:00:00Z');

  it('derives the cutoff from a preset or a calendar date', () => {
    expect(nukeCutoff('day', null, now)).toBe('2026-11-29T12:00:00.000Z');
    expect(nukeCutoff('week', null, now)).toBe('2026-11-23T12:00:00.000Z');
    expect(nukeCutoff('month', null, now)).toBe('2026-10-30T12:00:00.000Z');
    expect(nukeCutoff('date', null, now)).toBeNull();
    expect(nukeCutoff('date', 'not-a-date', now)).toBeNull();
    expect(new Date(nukeCutoff('date', '2026-11-23', now) ?? '').getDate()).toBe(23);
  });

  const list = [
    makeMessage({ mailboxId: 'a', receivedAt: '2026-11-20T00:00:00Z' }),
    makeMessage({ mailboxId: 'a', receivedAt: '2026-11-19T00:00:00Z', kept: true }),
    makeMessage({ mailboxId: 'a', receivedAt: '2026-11-29T00:00:00Z' }),
    makeMessage({ mailboxId: 'b', receivedAt: '2026-11-20T00:00:00Z' }),
  ];
  const cutoff = '2026-11-23T00:00:00Z';

  it('summarises and splits this mailbox before the cutoff, leaving kept mail', () => {
    expect(nukeSummary(list, 'a', cutoff)).toEqual({ count: 1, keptStays: 1 });
    const split = splitByNuke(list, 'a', cutoff, '2026-11-30T00:00:00Z');
    expect(split.taken.map((m) => m.archivedAt)).toEqual(['2026-11-30T00:00:00Z']);
    expect(split.left).toHaveLength(3);
  });

  it('words the preview, button and done line truthfully', () => {
    expect(nukePreview('date', null, null)).toMatch(/Pick a date/);
    expect(nukePreview('week', cutoff, null)).toBe('Counting…');
    expect(nukePreview('week', cutoff, { count: 6, keptStays: 0 })).toBe(
      '6 messages arrived more than a week ago and would be archived.',
    );
    // The kept ones are named as OUTSIDE the count: "6 would go, 2 kept stay"
    // read as 6 of which 2 stay.
    expect(nukePreview('date', cutoff, { count: 1, keptStays: 2 })).toMatch(
      /^1 message arrived before Nov 2[23], 2026 and would be archived\. 2 kept messages from the same time are not counted and stay\.$/,
    );
    expect(nukePreview('week', cutoff, { count: 0, keptStays: 1 })).toBe(
      'Nothing here arrived more than a week ago. 1 kept message from the same time is not counted and stays.',
    );
    expect(nukeButtonLabel(1)).toBe('Archive 1 message');
    expect(nukeButtonLabel(4)).toBe('Archive 4 messages');
    expect(nukeDoneLabel(0)).toBe('Archived 0 messages');
  });
});
