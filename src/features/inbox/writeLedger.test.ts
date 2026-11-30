import { describe, it, expect, beforeEach } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { clearLedger, forget, inInbox, remember, settle, settleOne } from './writeLedger';

describe('writeLedger', () => {
  beforeEach(() => clearLedger());

  it('keeps our decision on a row a stale read answered with the old value', () => {
    const row = makeMessage({ id: 'm1', read: false });
    remember(['m1'], { read: true });
    expect(settle([row])[0].read).toBe(true);
  });

  it('lets go once the server agrees, and leaves other rows alone', () => {
    remember(['m1'], { read: true });
    const other = makeMessage({ id: 'm2', read: false });
    expect(settle([makeMessage({ id: 'm1', read: true }), other])[1]).toBe(other);
    // Echoed: the next stale answer is no longer overridden.
    expect(settle([makeMessage({ id: 'm1', read: false })])[0].read).toBe(false);
  });

  it('merges writes to one row and drops them all when the write fails', () => {
    remember(['m1'], { read: true });
    remember(['m1'], { kept: true });
    const patched = settle([makeMessage({ id: 'm1', read: false, kept: false })])[0];
    expect([patched.read, patched.kept]).toEqual([true, true]);
    forget(['m1']);
    expect(settle([makeMessage({ id: 'm1', read: false })])[0].read).toBe(false);
  });

  it('handles archive and folder, one row or none', () => {
    remember(['m1'], { archivedAt: 'now' });
    expect(settleOne(makeMessage({ id: 'm1', archivedAt: null }))?.archivedAt).toBe('now');
    expect(settleOne(null)).toBeNull();
    remember(['m2'], { folder: 'Receipts' });
    expect(settleOne(makeMessage({ id: 'm2' }))?.folder).toBe('Receipts');
  });

  it('knows what belongs in the inbox', () => {
    expect(inInbox(makeMessage({ archivedAt: null, folder: null }))).toBe(true);
    expect(inInbox(makeMessage({ archivedAt: 'now' }))).toBe(false);
    expect(inInbox(makeMessage({ folder: 'Receipts' }))).toBe(false);
  });
});
