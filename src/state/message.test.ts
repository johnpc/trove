import { describe, it, expect } from 'vitest';
import { makeMessage } from '../test/fixtures';
import { isSwept, messageStatus, triagePatch, triageTransition } from './message';

describe('message machine', () => {
  it('derives one status per message, archived > kept > read > fresh', () => {
    expect(messageStatus(makeMessage())).toBe('fresh');
    expect(messageStatus(makeMessage({ seen: true }))).toBe('read');
    expect(messageStatus(makeMessage({ seen: true, kept: true }))).toBe('kept');
    expect(messageStatus(makeMessage({ kept: true, archivedAt: '2026-11-29T00:00:00Z' }))).toBe(
      'archived',
    );
  });

  it('maps every event to the fields it writes', () => {
    expect(triagePatch({ type: 'SEEN' })).toEqual({ seen: true });
    expect(triagePatch({ type: 'KEEP' })).toEqual({ kept: true });
    expect(triagePatch({ type: 'UNKEEP' })).toEqual({ kept: false });
    expect(triagePatch({ type: 'ARCHIVE', at: 't' })).toEqual({ archivedAt: 't' });
    expect(triagePatch({ type: 'RESTORE' })).toEqual({ archivedAt: null, seen: false });
  });

  it('walks the lifecycle: fresh → read → kept → archived → restored', () => {
    let m = makeMessage();
    m = triageTransition(m, { type: 'SEEN' });
    expect(messageStatus(m)).toBe('read');
    expect(isSwept(m)).toBe(true);
    m = triageTransition(m, { type: 'KEEP' });
    expect(isSwept(m)).toBe(false);
    m = triageTransition(m, { type: 'ARCHIVE', at: '2026-11-29T00:00:00Z' });
    expect(messageStatus(m)).toBe('archived');
    m = triageTransition(m, { type: 'RESTORE' });
    expect(messageStatus(m)).toBe('kept');
    // Restored mail is fresh again: un-keeping it must not make it sweepable at once.
    expect(messageStatus(triageTransition(m, { type: 'UNKEEP' }))).toBe('fresh');
  });
});
