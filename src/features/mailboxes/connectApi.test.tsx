import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

const mutations = vi.hoisted(() => ({
  connectGmail: vi.fn(),
  connectImap: vi.fn(),
  removeMailbox: vi.fn(),
}));
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { mutations },
}));

import { connectGmail, connectImap, useAddMailbox, useRemoveMailbox } from './connectApi';
import { ARCHIVE_KEY, FOLDERS_KEY, INBOX_KEY } from '../inbox/cacheKeys';
import { MAILBOXES_KEY } from '../settings/mailboxApi';

describe('connectApi', () => {
  it('unwraps the mutations and refuses an empty result', async () => {
    mutations.connectGmail.mockResolvedValue({ data: { id: 'g', address: 'me@gmail.com' } });
    expect(await connectGmail('code', 'https://x/cb')).toMatchObject({ id: 'g' });
    expect(mutations.connectGmail).toHaveBeenCalledWith({
      code: 'code',
      redirectUri: 'https://x/cb',
    });
    mutations.connectImap.mockResolvedValue({ data: null });
    await expect(
      connectImap({ host: 'h', port: 993, username: 'u', password: 'p', displayName: 'd' }),
    ).rejects.toThrow('no mailbox');
    mutations.connectGmail.mockResolvedValue({ data: null, errors: [{ message: 'denied' }] });
    await expect(connectGmail('c', 'r')).rejects.toThrow('denied');
  });
  it('useAddMailbox inserts into the cached list, sorted, replacing a stale copy', () => {
    const qc = new QueryClient();
    qc.setQueryData(MAILBOXES_KEY, [
      { id: 'b', displayName: 'Work' },
      { id: 'a', displayName: 'Personal' },
    ]);
    const { result } = renderHook(() => useAddMailbox(), {
      wrapper: ({ children }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>,
    });
    result.current({ id: 'c', displayName: 'Gmail' } as never);
    result.current({ id: 'a', displayName: 'Personal 2' } as never);
    expect(qc.getQueryData<{ id: string }[]>(MAILBOXES_KEY)?.map((m) => m.id)).toEqual([
      'c',
      'a',
      'b',
    ]);
  });

  it('useRemoveMailbox drops the mailbox and everything of its from every cache', async () => {
    mutations.removeMailbox.mockResolvedValue({ data: true });
    const qc = new QueryClient();
    qc.setQueryData(MAILBOXES_KEY, [{ id: 'a' }, { id: 'b' }]);
    qc.setQueryData(INBOX_KEY, [
      { id: 'm1', mailboxId: 'a' },
      { id: 'm2', mailboxId: 'b' },
    ]);
    qc.setQueryData(ARCHIVE_KEY, [{ id: 'm3', mailboxId: 'a' }]);
    qc.setQueryData(FOLDERS_KEY, [
      { id: 'f1', mailboxId: 'a' },
      { id: 'f2', mailboxId: 'b' },
    ]);
    const { result } = renderHook(() => useRemoveMailbox(), {
      wrapper: ({ children }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>,
    });
    act(() => result.current.mutate('a'));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mutations.removeMailbox).toHaveBeenCalledWith({ mailboxId: 'a' });
    expect(qc.getQueryData<{ id: string }[]>(MAILBOXES_KEY)?.map((m) => m.id)).toEqual(['b']);
    expect(qc.getQueryData<{ id: string }[]>(INBOX_KEY)?.map((m) => m.id)).toEqual(['m2']);
    expect(qc.getQueryData<{ id: string }[]>(ARCHIVE_KEY)).toEqual([]);
    expect(qc.getQueryData<{ id: string }[]>(FOLDERS_KEY)?.map((m) => m.id)).toEqual(['f2']);
  });
});
