import { describe, it, expect } from 'vitest';
import {
  countBefore,
  cutoffDateLabel,
  nukeButtonLabel,
  nukeCutoff,
  nukeDoneLabel,
  nukePreview,
  splitByNuke,
} from './nukeRange';
import { makeMessage } from '../../test/fixtures';

describe('nukeRange', () => {
  const now = new Date('2026-11-30T12:00:00Z');

  it('derives the cutoff from a preset or a calendar date', () => {
    expect(nukeCutoff('day', null, now)).toBe('2026-11-29T12:00:00.000Z');
    expect(nukeCutoff('week', null, now)).toBe('2026-11-23T12:00:00.000Z');
    expect(nukeCutoff('month', null, now)).toBe('2026-10-31T12:00:00.000Z');
    expect(nukeCutoff('date', null, now)).toBeNull();
    expect(nukeCutoff('date', 'not-a-date', now)).toBeNull();
    expect(new Date(nukeCutoff('date', '2026-11-23', now) ?? '').getDate()).toBe(23);
  });

  it('counts only this mailbox before the cutoff and words the labels', () => {
    const list = [
      makeMessage({ mailboxId: 'a', receivedAt: '2026-11-20T00:00:00Z' }),
      makeMessage({ mailboxId: 'a', receivedAt: '2026-11-29T00:00:00Z' }),
      makeMessage({ mailboxId: 'b', receivedAt: '2026-11-20T00:00:00Z' }),
    ];
    expect(countBefore(list, 'a', '2026-11-23T00:00:00Z')).toBe(1);
    const split = splitByNuke(list, 'a', '2026-11-23T00:00:00Z', '2026-11-30T00:00:00Z');
    expect(split.taken.map((m) => m.archivedAt)).toEqual(['2026-11-30T00:00:00Z']);
    expect(split.left).toHaveLength(2);
    expect(nukeButtonLabel(1)).toBe('Archive 1 message');
    expect(nukeButtonLabel(4)).toBe('Archive 4 messages');
    expect(nukeDoneLabel(1)).toBe('Archived 1 message');
    expect(nukeDoneLabel(0)).toBe('Archived 0 messages');
    expect(cutoffDateLabel('2026-11-23T12:00:00Z')).toMatch(/Nov 23, 2026/);
    expect(nukePreview(null, 3)).toMatch(/Pick a date/);
    expect(nukePreview('2026-11-23T12:00:00Z', 1)).toMatch(
      /^1 message in this inbox arrived before/,
    );
    expect(nukePreview('2026-11-23T12:00:00Z', 2)).toMatch(/^2 messages/);
  });
});
