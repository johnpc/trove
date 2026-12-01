import { describe, expect, it } from 'vitest';
import { countLabel, lastSyncOf, statusLine, syncedLabel } from './listFoot';

const now = new Date('2026-12-01T12:00:00Z');

describe('listStatus', () => {
  it('takes the newest sync across the mailboxes, ignoring those that never ran', () => {
    expect(
      lastSyncOf([
        { lastSyncedAt: '2026-12-01T11:00:00Z' },
        { lastSyncedAt: null },
        { lastSyncedAt: '2026-12-01T11:59:00Z' },
        {},
      ]),
    ).toBe('2026-12-01T11:59:00Z');
    expect(lastSyncOf([{ lastSyncedAt: null }, {}])).toBeNull();
    expect(lastSyncOf([])).toBeNull();
  });

  it('says when, in Mail’s words and at its thresholds', () => {
    expect(syncedLabel(null, now)).toBe('');
    expect(syncedLabel('2026-12-01T11:59:30Z', now)).toBe('Updated just now');
    expect(syncedLabel('2026-12-01T11:59:00Z', now)).toBe('Updated 1 minute ago');
    expect(syncedLabel('2026-12-01T11:16:00Z', now)).toBe('Updated 44 minutes ago');
    expect(syncedLabel('2026-12-01T08:00:00Z', now)).toMatch(/^Updated at /);
    expect(syncedLabel('2026-11-28T08:00:00Z', now)).toMatch(/^Updated Nov 2[78]$/);
  });

  it('counts messages, and an empty list says nothing here', () => {
    expect(countLabel(0)).toBe('');
    expect(countLabel(1)).toBe('1 message');
    expect(countLabel(14)).toBe('14 messages');
    expect(statusLine(14, '2026-12-01T11:59:30Z', now)).toBe('14 messages · Updated just now');
    expect(statusLine(0, '2026-12-01T11:59:30Z', now)).toBe('Updated just now');
    // Nothing synced yet: the count alone, never a line about a sync.
    expect(statusLine(14, null, now)).toBe('14 messages');
    expect(statusLine(0, null, now)).toBe('');
  });
});
