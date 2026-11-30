import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { makeQueryClient, queryWrapper } from '../../test/queryWrapper';
import { ARCHIVE_KEY } from '../inbox/archiveApi';
import { INBOX_KEY } from '../inbox/inboxApi';

const mutations = vi.hoisted(() => ({ nukeMailbox: vi.fn() }));
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { mutations },
}));

import { useNukeMailbox } from './nukeApi';

describe('useNukeMailbox', () => {
  beforeEach(() => vi.clearAllMocks());
  const old = makeMessage({ mailboxId: 'a', receivedAt: '2026-11-01T00:00:00Z' });
  const keptOld = makeMessage({ mailboxId: 'a', receivedAt: '2026-11-01T00:00:00Z', kept: true });
  const fresh = makeMessage({ mailboxId: 'a', receivedAt: '2026-11-29T00:00:00Z' });
  const other = makeMessage({ mailboxId: 'b', receivedAt: '2026-11-01T00:00:00Z' });
  const before = '2026-11-23T00:00:00Z';

  it('moves the unkept old rows to the archive cache at press time and returns ids + rows', async () => {
    const qc = makeQueryClient();
    qc.setQueryData(INBOX_KEY, [old, keptOld, fresh, other]);
    qc.setQueryData(ARCHIVE_KEY, []);
    mutations.nukeMailbox.mockResolvedValue({ data: [old.id, null] });
    const { result } = renderHook(() => useNukeMailbox(), { wrapper: queryWrapper(qc) });
    act(() => result.current.mutate({ mailboxId: 'a', before }));
    await waitFor(() => expect(qc.getQueryData(INBOX_KEY)).toEqual([keptOld, fresh, other]));
    expect((qc.getQueryData(ARCHIVE_KEY) as { id: string }[]).map((m) => m.id)).toEqual([old.id]);
    await waitFor(() => expect(result.current.data?.ids).toEqual([old.id]));
    expect(result.current.data?.rows.map((r) => r.id)).toEqual([old.id]);
    expect(mutations.nukeMailbox).toHaveBeenCalledWith({ mailboxId: 'a', before });
  });

  it('on failure asks for both lists again instead of guessing; a null reply is empty', async () => {
    const qc = makeQueryClient();
    const invalidate = vi.spyOn(qc, 'invalidateQueries');
    qc.setQueryData(INBOX_KEY, [old]);
    mutations.nukeMailbox.mockResolvedValue({ data: null, errors: [{ message: 'denied' }] });
    const { result } = renderHook(() => useNukeMailbox(), { wrapper: queryWrapper(qc) });
    act(() => result.current.mutate({ mailboxId: 'a', before }));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: INBOX_KEY });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ARCHIVE_KEY });

    mutations.nukeMailbox.mockResolvedValue({ data: null });
    act(() => result.current.mutate({ mailboxId: 'a', before }));
    await waitFor(() => expect(result.current.data?.ids).toEqual([]));
  });
});
