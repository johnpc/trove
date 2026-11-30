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
  const fresh = makeMessage({ mailboxId: 'a', receivedAt: '2026-11-29T00:00:00Z' });
  const other = makeMessage({ mailboxId: 'b', receivedAt: '2026-11-01T00:00:00Z' });

  it('moves the affected rows to the archive cache at press time and returns the count', async () => {
    const qc = makeQueryClient();
    qc.setQueryData(INBOX_KEY, [old, fresh, other]);
    qc.setQueryData(ARCHIVE_KEY, []);
    mutations.nukeMailbox.mockResolvedValue({ data: 1 });
    const { result } = renderHook(() => useNukeMailbox(), { wrapper: queryWrapper(qc) });
    act(() => result.current.mutate({ mailboxId: 'a', before: '2026-11-23T00:00:00Z' }));
    // onMutate awaits cancelQueries, so the patch lands a tick later — but before the reply.
    await waitFor(() => expect(qc.getQueryData(INBOX_KEY)).toEqual([fresh, other]));
    expect((qc.getQueryData(ARCHIVE_KEY) as { id: string }[]).map((m) => m.id)).toEqual([old.id]);
    await waitFor(() => expect(result.current.data).toBe(1));
    expect(mutations.nukeMailbox).toHaveBeenCalledWith({
      mailboxId: 'a',
      before: '2026-11-23T00:00:00Z',
    });
  });

  it('puts both caches back when the call fails; a null reply counts as zero', async () => {
    const qc = makeQueryClient();
    qc.setQueryData(INBOX_KEY, [old]);
    mutations.nukeMailbox.mockResolvedValue({ data: null, errors: [{ message: 'denied' }] });
    const { result } = renderHook(() => useNukeMailbox(), { wrapper: queryWrapper(qc) });
    act(() => result.current.mutate({ mailboxId: 'a', before: '2026-11-23T00:00:00Z' }));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(qc.getQueryData(INBOX_KEY)).toEqual([old]);

    mutations.nukeMailbox.mockResolvedValue({ data: null });
    act(() => result.current.mutate({ mailboxId: 'a', before: '2026-11-23T00:00:00Z' }));
    await waitFor(() => expect(result.current.data).toBe(0));
  });
});
