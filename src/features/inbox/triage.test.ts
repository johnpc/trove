import { describe, it, expect } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import {
  archivedLabel,
  formatFull,
  formatReceived,
  releaseLabel,
  restoredLabel,
  initialOf,
  keptOnly,
  sortByReceived,
  sweepLabel,
  sweepTargets,
  withoutIds,
} from './triage';

describe('triage', () => {
  it('sweeps only seen + unkept + unarchived messages', () => {
    const seen = makeMessage({ seen: true });
    const kept = makeMessage({ seen: true, kept: true });
    const fresh = makeMessage({ seen: false });
    const gone = makeMessage({ seen: true, archivedAt: '2026-11-29T00:00:00Z' });
    expect(sweepTargets([seen, kept, fresh, gone])).toEqual([seen]);
    expect(keptOnly([seen, kept, fresh])).toEqual([kept]);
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
    expect(archivedLabel(1)).toBe('Archived 1 email');
    expect(archivedLabel(4)).toBe('Archived 4 emails');
    expect(sweepLabel(0)).toBe('Nothing read yet');
    expect(sweepLabel(1)).toBe('Swipe to archive 1 read email');
    expect(sweepLabel(7)).toBe('Swipe to archive 7 read emails');
    expect(sweepLabel(7, 'Drag')).toBe('Drag to archive 7 read emails');
    expect(releaseLabel(3)).toBe('Release to archive 3');
  });

  it('formats today as a time and other days as a short date', () => {
    const now = new Date('2026-11-29T20:00:00Z');
    const today = new Date('2026-11-29T15:04:00Z');
    expect(formatReceived(today.toISOString(), now)).toMatch(/\d/);
    expect(formatReceived(today.toISOString(), now)).not.toMatch(/Nov/);
    expect(formatReceived('2026-11-02T12:00:00Z', now)).toMatch(/Nov/);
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
    expect(restoredLabel(1)).toBe('Restored 1 email as unread');
    expect(restoredLabel(3)).toBe('Restored 3 emails as unread');
  });
});
