import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { makeQueryClient, queryWrapper } from '../../test/queryWrapper';

const models = vi.hoisted(() => ({ Message: { list: vi.fn(), update: vi.fn() } }));
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { models },
}));

import { INBOX_KEY, useArchiveMessages, useRestoreMessages, useTriageMessage } from './inboxApi';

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

  it('every mutation tolerates an empty cache', async () => {
    const qc = makeQueryClient();
    const m = makeMessage();
    const t = renderHook(() => useTriageMessage(), { wrapper: queryWrapper(qc) });
    act(() => t.result.current.mutate({ id: m.id, event: { type: 'SEEN' } }));
    await waitFor(() => expect(t.result.current.isSuccess).toBe(true));
    expect(qc.getQueryData(INBOX_KEY)).toEqual([]);
    const a = renderHook(() => useArchiveMessages(), { wrapper: queryWrapper(qc) });
    act(() => a.result.current.mutate({ ids: [m.id], at: 'now' }));
    await waitFor(() => expect(a.result.current.isSuccess).toBe(true));
    expect(qc.getQueryData(INBOX_KEY)).toEqual([]);
    const r = renderHook(() => useRestoreMessages(), { wrapper: queryWrapper(makeQueryClient()) });
    act(() => r.result.current.mutate({ rows: [m] }));
    await waitFor(() => expect(r.result.current.isSuccess).toBe(true));
  });

  it('useArchiveMessages removes the rows and writes archivedAt to each', async () => {
    const qc = makeQueryClient();
    const [a, b, c] = [makeMessage(), makeMessage(), makeMessage()];
    qc.setQueryData(INBOX_KEY, [a, b, c]);
    const { result } = renderHook(() => useArchiveMessages(), { wrapper: queryWrapper(qc) });
    act(() => result.current.mutate({ ids: [a.id, c.id], at: '2026-11-29T00:00:00Z' }));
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
      expect(qc.getQueryData(INBOX_KEY)).toEqual([
        newer,
        { ...older, archivedAt: null, seen: false },
      ]),
    );
    // The row is back on screen at once, but the write waits for the archive it undoes.
    expect(models.Message.update).not.toHaveBeenCalled();
    release();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(models.Message.update).toHaveBeenCalledWith({
      id: older.id,
      archivedAt: null,
      seen: false,
    });
  });
});
