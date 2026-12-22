import { describe, it, expect } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import {
  withHits,
  archivedLabel,
  formatFull,
  formatReceived,
  releaseLabel,
  restoredLabel,
  initialOf,
  sortByReceived,
  sweepLabel,
  sweepTargets,
  withoutIds,
  matching,
} from './triage';

describe('triage', () => {
  it('sweeps only seen + unkept + unarchived messages', () => {
    const seen = makeMessage();
    const kept = makeMessage({ kept: true });
    const fresh = makeMessage();
    const gone = makeMessage({ archivedAt: '2026-11-29T00:00:00Z' });
    const seenIds = new Set([seen.id, kept.id, gone.id]);
    expect(sweepTargets([seen, kept, fresh, gone], seenIds)).toEqual([seen]);
  });

  it('sorts newest first without mutating and removes by id', () => {
    const a = makeMessage({ receivedAt: '2026-11-01T00:00:00Z' });
    const b = makeMessage({ receivedAt: '2026-11-02T00:00:00Z' });
    const list = [a, b];
    expect(sortByReceived(list).map((m) => m.id)).toEqual([b.id, a.id]);
    expect(list[0]).toBe(a);
    expect(withoutIds(list, new Set([a.id]))).toEqual([b]);
  });

  it('writes the toast and handle labels with correct plurals', () => {
    expect(archivedLabel(1)).toBe('Archived 1 message');
    expect(archivedLabel(4)).toBe('Archived 4 messages');
    expect(sweepLabel(0)).toBe('Nothing seen to sweep yet');
    expect(sweepLabel(1)).toBe('Slide to archive 1 seen');
    expect(sweepLabel(7)).toBe('Slide to archive 7 seen');
    expect(releaseLabel(3)).toBe('Archive 3');
  });

  it('formats today as a time and other days as a short date', () => {
    const now = new Date('2026-11-29T20:00:00Z');
    const today = new Date('2026-11-29T15:04:00Z');
    expect(formatReceived(today.toISOString(), now)).toMatch(/\d/);
    expect(formatReceived(today.toISOString(), now)).not.toMatch(/Nov/);
    expect(formatReceived('2026-11-02T12:00:00Z', now)).toMatch(/Nov/);
    // Mail's words for the recent past.
    const local = (d: string) => new Date(d).toISOString();
    expect(formatReceived(local('2026-11-28T12:00:00'), new Date('2026-11-29T20:00:00'))).toBe(
      'Yesterday',
    );
    expect(formatReceived(local('2026-11-25T12:00:00'), new Date('2026-11-29T20:00:00'))).toBe(
      'Wednesday',
    );
    expect(formatReceived(local('2026-11-20T12:00:00'), new Date('2026-11-29T20:00:00'))).toMatch(
      /Nov 20/,
    );
  });

  it('formats the reading-view timestamp as Today or a short weekday date', () => {
    const now = new Date('2026-11-29T20:00:00Z');
    expect(formatFull('2026-11-29T15:04:00Z', now)).toMatch(/^Today, /);
    expect(formatFull('2026-11-02T12:00:00Z', now)).toMatch(/Nov 2, /);
  });

  it('takes a safe initial', () => {
    expect(initialOf('priya')).toBe('P');
    expect(initialOf('  ')).toBe('?');
  });
});

describe('restoredLabel', () => {
  it('names the count and that the rows are unread again', () => {
    expect(restoredLabel(1)).toBe('Restored 1 message');
    expect(restoredLabel(3)).toBe('Restored 3 messages');
  });

  it('matching narrows by every typed word across sender, address, subject and preview', () => {
    const mom = makeMessage({
      fromName: 'Mom',
      subject: 'Thanksgiving photos',
      snippet: 'the dog',
    });
    const jira = makeMessage({
      fromName: 'Jira',
      fromAddress: 'bot@atlassian.net',
      subject: 'Sync',
    });
    expect(matching([mom, jira], '')).toEqual([mom, jira]);
    expect(matching([mom, jira], 'mom')).toEqual([mom]);
    expect(matching([mom, jira], 'photos dog')).toEqual([mom]);
    expect(matching([mom, jira], 'atlassian')).toEqual([jira]);
    expect(matching([mom, jira], 'nothing here')).toEqual([]);
  });

  it("withHits joins the server's finds to the list, newest first, the list's own row winning", () => {
    const held = makeMessage({ id: 'a', receivedAt: '2026-11-20T00:00:00Z', kept: true });
    const stale = { ...held, kept: false };
    const old = makeMessage({ id: 'b', receivedAt: '2024-01-01T00:00:00Z' });
    const fresh = makeMessage({ id: 'c', receivedAt: '2026-12-01T00:00:00Z' });
    expect(withHits([held], [])).toEqual([held]);
    expect(withHits([held], [stale, old, fresh]).map((m) => m.id)).toEqual(['c', 'a', 'b']);
    expect(withHits([held], [stale])[0].kept).toBe(true);
  });
});
