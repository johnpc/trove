import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { makeQueryClient, queryWrapper } from '../../test/queryWrapper';
import { INBOX_KEY } from '../inbox/inboxApi';

const mutations = vi.hoisted(() => ({ nukeMailbox: vi.fn() }));
const models = vi.hoisted(() => ({ Message: { list: vi.fn(), update: vi.fn() } }));
const toast = vi.hoisted(() => ({ showToast: vi.fn() }));
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { mutations, models },
}));
vi.mock('../shell/toastBus', () => toast);

import { useNuke } from './useNuke';

describe('useNuke', () => {
  beforeEach(() => vi.clearAllMocks());
  // Far from the cutoff on both sides, so the local-midnight cutoff is timezone-proof.
  const old = makeMessage({ mailboxId: 'a', receivedAt: '2026-10-15T00:00:00Z' });

  const setup = () => {
    const qc = makeQueryClient();
    qc.setQueryData(INBOX_KEY, [
      old,
      makeMessage({ mailboxId: 'a', receivedAt: '2026-11-20T00:00:00Z' }),
      makeMessage({ mailboxId: 'b', receivedAt: '2026-10-15T00:00:00Z' }),
    ]);
    return { qc, ...renderHook(() => useNuke('a'), { wrapper: queryWrapper(qc) }) };
  };

  it('counts what a date would take, confirms, runs, reports done and offers Undo', async () => {
    const { result, qc } = setup();
    act(() => result.current.setPreset('date'));
    expect(result.current.cutoff).toBeNull();
    expect(result.current.summary).toBeNull();
    act(() => result.current.setDate('2026-11-02'));
    expect(result.current.count).toBe(1);
    mutations.nukeMailbox.mockResolvedValue({ data: [old.id] });
    act(() => result.current.confirm()); // not confirming yet: ignored
    expect(mutations.nukeMailbox).not.toHaveBeenCalled();
    act(() => result.current.ask());
    expect(result.current.state.status).toBe('confirming');
    act(() => result.current.confirm());
    await waitFor(() => expect(result.current.state.status).toBe('done'));
    expect(toast.showToast).toHaveBeenCalledWith(
      'Archived 1 message',
      expect.objectContaining({ label: 'Undo' }),
      10_000,
    );
    // Undo puts the row back in the inbox cache and restores it on the server.
    models.Message.update.mockResolvedValue({ data: {} });
    const undo = toast.showToast.mock.calls[0][1] as { run: () => void };
    act(() => undo.run());
    await waitFor(() =>
      expect((qc.getQueryData(INBOX_KEY) as { id: string }[]).map((m) => m.id)).toContain(old.id),
    );
    expect(toast.showToast).toHaveBeenLastCalledWith('Restored 1 email', undefined, 4000);
    expect(result.current.state.status).toBe('picking'); // the clean-up is on offer again
  });

  it('cancel returns to picking; a failed call is reported in plain words', async () => {
    const { result } = setup();
    act(() => result.current.ask());
    act(() => result.current.cancel());
    expect(result.current.state.status).toBe('picking');
    mutations.nukeMailbox.mockResolvedValue({ data: null, errors: [{ message: 'denied' }] });
    act(() => result.current.ask());
    act(() => result.current.confirm());
    await waitFor(() => expect(result.current.state.status).toBe('failed'));
    expect(result.current.state).toMatchObject({ error: expect.stringMatching(/did not finish/) });
  });
});
