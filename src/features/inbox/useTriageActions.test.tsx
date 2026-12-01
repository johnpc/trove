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

  it('toggleRead un-sees a message being marked unread, so the next sweep leaves it', () => {
    const { result } = renderHook(() => useTriageActions(), { wrapper: queryWrapper() });
    const read = makeMessage({ read: true });
    act(() => result.current.toggleRead(read));
    expect(session.unsee).toHaveBeenCalledWith([read.id]);
    expect(api.patch).toHaveBeenCalledWith({ id: read.id, event: { type: 'UNREAD' } });
    act(() => result.current.toggleRead(makeMessage({ read: false })));
    expect(session.unsee).toHaveBeenCalledTimes(1);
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
    expect(api.archive).toHaveBeenCalledWith({ rows, at: now.toISOString() });
    expect(showToast).toHaveBeenCalledWith('Archived 2 messages', expect.anything(), UNDO_MS);
    showToast.mock.calls[0][1].run();
    expect(api.restore).toHaveBeenCalledWith({ rows, after: expect.any(Promise) });
    expect(session.unsee).toHaveBeenCalledWith(rows.map((r) => r.id));
    expect(showToast).toHaveBeenLastCalledWith('Restored 2 messages', undefined, 4000);
    // A failed archive must not block Undo: the gate resolves either way.
    await expect(api.restore.mock.calls[0][0].after).resolves.toBeUndefined();
  });

  it('a second archive inside the Undo window joins the first: one Undo brings both back', () => {
    api.archive.mockResolvedValue(undefined);
    const { result } = renderHook(() => useTriageActions(), { wrapper: queryWrapper() });
    const first = [makeMessage()];
    const second = [makeMessage(), makeMessage()];
    const t0 = new Date('2026-12-01T12:00:00Z');
    act(() => result.current.archiveMany(first, t0));
    act(() => result.current.archiveMany(second, new Date(t0.getTime() + 3000)));
    expect(showToast).toHaveBeenLastCalledWith('Archived 3 messages', expect.anything(), UNDO_MS);
    showToast.mock.calls.at(-1)?.[1].run();
    expect(api.restore).toHaveBeenCalledWith({
      rows: [...first, ...second],
      after: expect.any(Promise),
    });
    // Past the window, a new archive starts a batch of its own.
    act(() => result.current.archiveMany(first, new Date(t0.getTime() + 60_000)));
    expect(showToast).toHaveBeenLastCalledWith('Archived 1 message', expect.anything(), UNDO_MS);
  });

  it('an Undo ends its batch: the next archive counts only itself', () => {
    api.archive.mockResolvedValue(undefined);
    const { result } = renderHook(() => useTriageActions(), { wrapper: queryWrapper() });
    const swept = [makeMessage(), makeMessage(), makeMessage()];
    const later = [makeMessage()];
    const t0 = new Date('2026-12-01T12:00:00Z');
    act(() => result.current.archiveMany(swept, t0));
    act(() => showToast.mock.calls.at(-1)?.[1].run());
    api.restore.mockClear();
    // Still inside the ten seconds, but those three are already back.
    act(() => result.current.archiveMany(later, new Date(t0.getTime() + 2000)));
    expect(showToast).toHaveBeenLastCalledWith('Archived 1 message', expect.anything(), UNDO_MS);
    act(() => showToast.mock.calls.at(-1)?.[1].run());
    expect(api.restore).toHaveBeenCalledWith({ rows: later, after: expect.any(Promise) });
  });

  it('a row restored from the Archive leaves the batch: Undo neither counts nor restores it again', () => {
    api.archive.mockResolvedValue(undefined);
    const { result } = renderHook(() => useTriageActions(), { wrapper: queryWrapper() });
    const [a, b] = [makeMessage(), makeMessage()];
    const t0 = new Date('2026-12-02T12:00:00Z');
    act(() => result.current.archiveMany([a, b], t0));
    act(() => result.current.restoreMany([a]));
    expect(api.restore).toHaveBeenLastCalledWith({ rows: [a] });
    expect(showToast).toHaveBeenLastCalledWith('Restored 1 message');
    act(() => showToast.mock.calls.find((call) => call[1]?.label === 'Undo')?.[1].run());
    expect(api.restore).toHaveBeenLastCalledWith({ rows: [b], after: expect.any(Promise) });
    // Spent: pressing the same Undo again is a no-op, not a second restore.
    api.restore.mockClear();
    act(() => showToast.mock.calls.find((call) => call[1]?.label === 'Undo')?.[1].run());
    expect(api.restore).not.toHaveBeenCalled();
  });

  it('restoreMany ignores an empty selection', () => {
    const { result } = renderHook(() => useTriageActions(), { wrapper: queryWrapper() });
    act(() => result.current.restoreMany([]));
    expect(api.restore).not.toHaveBeenCalled();
  });

  it('archiveMany ignores an empty selection', () => {
    api.archive.mockResolvedValue(undefined);
    const { result } = renderHook(() => useTriageActions(), { wrapper: queryWrapper() });
    act(() => result.current.archiveMany([]));
    expect(api.archive).not.toHaveBeenCalled();
    expect(showToast).not.toHaveBeenCalled();
  });
});
