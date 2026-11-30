import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { makeQueryClient, queryWrapper } from '../../test/queryWrapper';
import { INBOX_KEY } from '../inbox/inboxApi';

const mutations = vi.hoisted(() => ({ nukeMailbox: vi.fn() }));
const toast = vi.hoisted(() => ({ showToast: vi.fn() }));
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { mutations, models: { Message: { list: vi.fn() } } },
}));
vi.mock('../shell/toastBus', () => toast);

import { useNuke } from './useNuke';

describe('useNuke', () => {
  beforeEach(() => vi.clearAllMocks());

  const setup = () => {
    const qc = makeQueryClient();
    qc.setQueryData(INBOX_KEY, [
      // Far from the cutoff on both sides, so the local-midnight cutoff is timezone-proof.
      makeMessage({ mailboxId: 'a', receivedAt: '2026-10-15T00:00:00Z' }),
      makeMessage({ mailboxId: 'a', receivedAt: '2026-11-20T00:00:00Z' }),
      makeMessage({ mailboxId: 'b', receivedAt: '2026-10-15T00:00:00Z' }),
    ]);
    return renderHook(() => useNuke('a'), { wrapper: queryWrapper(qc) });
  };

  it('counts what a date would take, confirms, runs, and reports done', async () => {
    const { result } = setup();
    act(() => result.current.setPreset('date'));
    expect(result.current.cutoff).toBeNull();
    expect(result.current.count).toBe(0);
    act(() => result.current.setDate('2026-11-02'));
    expect(result.current.count).toBe(1);
    mutations.nukeMailbox.mockResolvedValue({ data: 1 });
    act(() => result.current.confirm()); // not confirming yet: ignored
    expect(mutations.nukeMailbox).not.toHaveBeenCalled();
    act(() => result.current.ask());
    expect(result.current.state.status).toBe('confirming');
    act(() => result.current.confirm());
    await waitFor(() => expect(result.current.state.status).toBe('done'));
    expect(toast.showToast).toHaveBeenCalledWith('Archived 1 message');
  });

  it('cancel returns to picking; a failed call is reported', async () => {
    const { result } = setup();
    act(() => result.current.ask());
    act(() => result.current.cancel());
    expect(result.current.state.status).toBe('picking');
    mutations.nukeMailbox.mockResolvedValue({ data: null, errors: [{ message: 'denied' }] });
    act(() => result.current.ask());
    act(() => result.current.confirm());
    await waitFor(() => expect(result.current.state.status).toBe('failed'));
    expect(result.current.state).toMatchObject({ error: 'denied' });
  });
});
