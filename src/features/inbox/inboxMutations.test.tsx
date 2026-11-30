import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import type { InboxMessage } from './triage';
import { makeQueryClient, queryWrapper } from '../../test/queryWrapper';

const models = vi.hoisted(() => ({ Message: { list: vi.fn(), update: vi.fn() } }));
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { models },
}));

import { ARCHIVE_KEY, INBOX_KEY, messageKey } from './cacheKeys';
import { useArchiveMessages, useRestoreMessages } from './inboxApi';
import { useTriageMessage } from './triageApi';

describe('inbox mutations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    models.Message.update.mockResolvedValue({ data: {} });
  });

  it('useTriageMessage applies the event to the cached row optimistically', async () => {
    const qc = makeQueryClient();
    const m = makeMessage();
    qc.setQueryData(INBOX_KEY, [m]);
    const { result } = renderHook(() => useTriageMessage(), { wrapper: queryWrapper(qc) });
    act(() => result.current.mutate({ id: m.id, event: { type: 'KEEP' } }));
    await waitFor(() => expect(qc.getQueryData(INBOX_KEY)).toEqual([{ ...m, kept: true }]));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(models.Message.update).toHaveBeenCalledWith({ id: m.id, kept: true });
  });

  it('useTriageMessage reaches the archive list and the message page cache too, and rolls all back', async () => {
    const qc = makeQueryClient();
    const m = makeMessage({ archivedAt: 't', read: true });
    qc.setQueryData(ARCHIVE_KEY, [m]);
    qc.setQueryData(messageKey(m.id), m);
    const { result } = renderHook(() => useTriageMessage(), { wrapper: queryWrapper(qc) });
    act(() => result.current.mutate({ id: m.id, event: { type: 'UNREAD' } }));
    await waitFor(() => expect(qc.getQueryData(ARCHIVE_KEY)).toEqual([{ ...m, read: false }]));
    expect(qc.getQueryData(messageKey(m.id))).toEqual({ ...m, read: false });
    expect(qc.getQueryData(INBOX_KEY)).toBeUndefined();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    models.Message.update.mockResolvedValue({ data: null, errors: [{ message: 'nope' }] });
    act(() => result.current.mutate({ id: m.id, event: { type: 'READ' } }));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(qc.getQueryData(ARCHIVE_KEY)).toEqual([{ ...m, read: false }]);
    expect(qc.getQueryData(messageKey(m.id))).toEqual({ ...m, read: false });
  });

  it('every mutation tolerates an empty cache', async () => {
    const qc = makeQueryClient();
    const m = makeMessage();
    const t = renderHook(() => useTriageMessage(), { wrapper: queryWrapper(qc) });
    act(() => t.result.current.mutate({ id: m.id, event: { type: 'READ' } }));
    await waitFor(() => expect(t.result.current.isSuccess).toBe(true));
    // A cache that was never loaded stays unloaded: nothing to patch, nothing invented.
    expect(qc.getQueryData(INBOX_KEY)).toBeUndefined();
    const a = renderHook(() => useArchiveMessages(), { wrapper: queryWrapper(qc) });
    act(() => a.result.current.mutate({ rows: [m], at: 'now' }));
    await waitFor(() => expect(a.result.current.isSuccess).toBe(true));
    expect(qc.getQueryData(INBOX_KEY)).toBeUndefined();
    const r = renderHook(() => useRestoreMessages(), { wrapper: queryWrapper(makeQueryClient()) });
    act(() => r.result.current.mutate({ rows: [m] }));
    await waitFor(() => expect(r.result.current.isSuccess).toBe(true));
  });

  it('useArchiveMessages removes the rows and writes archivedAt to each', async () => {
    const qc = makeQueryClient();
    const [a, b, c] = [makeMessage(), makeMessage(), makeMessage()];
    qc.setQueryData(INBOX_KEY, [a, b, c]);
    const { result } = renderHook(() => useArchiveMessages(), { wrapper: queryWrapper(qc) });
    act(() => result.current.mutate({ rows: [a, c], at: '2026-11-29T00:00:00Z' }));
    await waitFor(() => expect(qc.getQueryData(INBOX_KEY)).toEqual([b]));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(models.Message.update).toHaveBeenCalledTimes(2);
    expect(models.Message.update).toHaveBeenCalledWith({
      id: a.id,
      archivedAt: '2026-11-29T00:00:00Z',
    });
  });

  it('useRestoreMessages puts rows back in order and clears archivedAt', async () => {
    const qc = makeQueryClient();
    const newer = makeMessage({ receivedAt: '2026-11-20T00:00:00Z' });
    const older = makeMessage({
      receivedAt: '2026-11-10T00:00:00Z',
      archivedAt: '2026-11-29T00:00:00Z',
    });
    qc.setQueryData(INBOX_KEY, [newer]);
    const { result } = renderHook(() => useRestoreMessages(), { wrapper: queryWrapper(qc) });
    let release: () => void = () => {};
    const after = new Promise<void>((r) => (release = r));
    act(() => result.current.mutate({ rows: [older], after }));
    await waitFor(() =>
      expect(qc.getQueryData(INBOX_KEY)).toEqual([newer, { ...older, archivedAt: null }]),
    );
    // The row is back on screen at once, but the write waits for the archive it undoes.
    expect(models.Message.update).not.toHaveBeenCalled();
    release();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(models.Message.update).toHaveBeenCalledWith({ id: older.id, archivedAt: null });
  });

  it('archive moves rows into the archive list too, and a failure puts back only those rows', async () => {
    const qc = makeQueryClient();
    const [a, b] = [makeMessage(), makeMessage()];
    qc.setQueryData(INBOX_KEY, [a, b]);
    qc.setQueryData(ARCHIVE_KEY, []);
    // The write stays in flight until we say so, like a slow connection.
    let fail: () => void = () => {};
    models.Message.update.mockImplementation(
      () => new Promise((_r, reject) => (fail = () => reject(new Error('nope')))),
    );
    const { result } = renderHook(() => useArchiveMessages(), { wrapper: queryWrapper(qc) });
    act(() => result.current.mutate({ rows: [a], at: 't' }));
    await waitFor(() => expect(qc.getQueryData(INBOX_KEY)).toEqual([b]));
    expect(qc.getQueryData(ARCHIVE_KEY)).toEqual([{ ...a, archivedAt: 't' }]);
    // Meanwhile another optimistic change lands: b is kept.
    qc.setQueryData<InboxMessage[]>(INBOX_KEY, (l) => l?.map((m) => ({ ...m, kept: true })));
    fail();
    await waitFor(() => expect(result.current.isError).toBe(true));
    // a is back where it was; b's keep survives; the archive no longer holds a.
    expect(qc.getQueryData(INBOX_KEY)).toEqual(expect.arrayContaining([a, { ...b, kept: true }]));
    expect(qc.getQueryData(ARCHIVE_KEY)).toEqual([]);
  });

  it('restore never duplicates a row the poll already brought back', async () => {
    const qc = makeQueryClient();
    const m = makeMessage({ archivedAt: 't' });
    qc.setQueryData(INBOX_KEY, [{ ...m, archivedAt: null }]);
    const { result } = renderHook(() => useRestoreMessages(), { wrapper: queryWrapper(qc) });
    act(() => result.current.mutate({ rows: [m] }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(qc.getQueryData<InboxMessage[]>(INBOX_KEY)).toHaveLength(1);
  });
});
