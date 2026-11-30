import { describe, it, expect } from 'vitest';
import { makeMessage } from '../test/fixtures';
import { isSwept, messageStatus, triagePatch, triageTransition } from './message';

describe('message machine', () => {
  it('derives one status per message, archived > kept > seen > fresh', () => {
    expect(messageStatus(makeMessage(), false)).toBe('fresh');
    expect(messageStatus(makeMessage(), true)).toBe('seen');
    expect(messageStatus(makeMessage({ kept: true }), true)).toBe('kept');
    expect(
      messageStatus(makeMessage({ kept: true, archivedAt: '2026-11-29T00:00:00Z' }), true),
    ).toBe('archived');
  });

  it('maps every server event to the fields it writes; seen is not one of them', () => {
    expect(triagePatch({ type: 'KEEP' })).toEqual({ kept: true });
    expect(triagePatch({ type: 'UNKEEP' })).toEqual({ kept: false });
    expect(triagePatch({ type: 'READ' })).toEqual({ read: true });
    expect(triagePatch({ type: 'ARCHIVE', at: 't' })).toEqual({ archivedAt: 't' });
    expect(triagePatch({ type: 'RESTORE' })).toEqual({ archivedAt: null });
  });

  it('walks the lifecycle: seen → kept → archived → restored', () => {
    let m = makeMessage();
    expect(isSwept(m, true)).toBe(true);
    m = triageTransition(m, { type: 'KEEP' });
    expect(isSwept(m, true)).toBe(false);
    m = triageTransition(m, { type: 'ARCHIVE', at: '2026-11-29T00:00:00Z' });
    expect(messageStatus(m, true)).toBe('archived');
    m = triageTransition(m, { type: 'RESTORE' });
    expect(messageStatus(m, true)).toBe('kept');
    // Un-keeping a restored row: sweepable only if it is seen again in this session.
    expect(messageStatus(triageTransition(m, { type: 'UNKEEP' }), false)).toBe('fresh');
  });

  it('UNREAD puts the provider flag back', () => {
    expect(triagePatch({ type: 'UNREAD' })).toEqual({ read: false });
  });

  it('MOVE files a message (never archived at the same time); back with null; filed outranks kept', () => {
    expect(triagePatch({ type: 'MOVE', folder: 'Receipts' })).toEqual({
      folder: 'Receipts',
      archivedAt: null,
    });
    expect(triagePatch({ type: 'MOVE', folder: null })).toEqual({ folder: null, archivedAt: null });
    const filed = triageTransition(makeMessage({ kept: true }), {
      type: 'MOVE',
      folder: 'Receipts',
    });
    expect(messageStatus(filed, true)).toBe('filed');
    expect(isSwept(filed, true)).toBe(false);
    expect(messageStatus(triageTransition(filed, { type: 'MOVE', folder: null }), true)).toBe(
      'kept',
    );
  });
});
