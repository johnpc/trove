import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { queryWrapper } from '../../test/queryWrapper';

const api = vi.hoisted(() => ({ patch: vi.fn(), archive: vi.fn(), restore: vi.fn() }));
vi.mock('./inboxApi', () => ({
  useArchiveMessages: () => ({ mutateAsync: api.archive }),
  useRestoreMessages: () => ({ mutate: api.restore }),
}));
vi.mock('./triageApi', () => ({ useTriageMessage: () => ({ mutate: api.patch }) }));
const showToast = vi.hoisted(() => vi.fn());
vi.mock('../shell/toastBus', () => ({ showToast }));
const session = vi.hoisted(() => ({ markSeen: vi.fn(), unsee: vi.fn() }));
vi.mock('./seenSession', () => session);

import { UNDO_MS, useTriageActions } from './useTriageActions';

describe('useTriageActions', () => {
  beforeEach(() => vi.clearAllMocks());

  it('markSeen is a session mark with no server write; markRead writes once', () => {
    const { result } = renderHook(() => useTriageActions(), { wrapper: queryWrapper() });
    const m = makeMessage();
    act(() => result.current.markSeen(m));
    expect(session.markSeen).toHaveBeenCalledWith(m.id);
    expect(api.patch).not.toHaveBeenCalled();
    act(() => result.current.markRead(m));
    expect(api.patch).toHaveBeenCalledWith({ id: m.id, event: { type: 'READ' } });
    act(() => result.current.markRead(makeMessage({ read: true })));
    expect(api.patch).toHaveBeenCalledTimes(1);
  });

  it('toggleKept sends UNKEEP for kept rows and KEEP otherwise', () => {
    const { result } = renderHook(() => useTriageActions(), { wrapper: queryWrapper() });
    const m = makeMessage({ kept: true });
    act(() => result.current.toggleKept(m));
    expect(api.patch).toHaveBeenCalledWith({ id: m.id, event: { type: 'UNKEEP' } });
    const fresh = makeMessage();
    act(() => result.current.toggleKept(fresh));
    expect(api.patch).toHaveBeenCalledWith({ id: fresh.id, event: { type: 'KEEP' } });
  });

  it('archiveMany archives, toasts with Undo, and Undo restores after the archive settles', async () => {
    api.archive.mockRejectedValue(new Error('late failure'));
    const { result } = renderHook(() => useTriageActions(), { wrapper: queryWrapper() });
    const rows = [makeMessage(), makeMessage()];
    const now = new Date('2026-11-29T12:00:00Z');
    act(() => result.current.archiveMany(rows, now));
    expect(api.archive).toHaveBeenCalledWith({ ids: rows.map((r) => r.id), at: now.toISOString() });
    expect(showToast).toHaveBeenCalledWith('Archived 2 emails', expect.anything(), UNDO_MS);
    showToast.mock.calls[0][1].run();
    expect(api.restore).toHaveBeenCalledWith({ rows, after: expect.any(Promise) });
    expect(session.unsee).toHaveBeenCalledWith(rows.map((r) => r.id));
    expect(showToast).toHaveBeenLastCalledWith('Restored 2 emails', undefined, 4000);
    // A failed archive must not block Undo: the gate resolves either way.
    await expect(api.restore.mock.calls[0][0].after).resolves.toBeUndefined();
  });

  it('archiveMany ignores an empty selection', () => {
    api.archive.mockResolvedValue(undefined);
    const { result } = renderHook(() => useTriageActions(), { wrapper: queryWrapper() });
    act(() => result.current.archiveMany([]));
    expect(api.archive).not.toHaveBeenCalled();
    expect(showToast).not.toHaveBeenCalled();
  });
});
