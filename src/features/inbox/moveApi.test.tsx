import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { makeQueryClient, queryWrapper } from '../../test/queryWrapper';

const models = vi.hoisted(() => ({ Message: { update: vi.fn() } }));
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { models },
}));

import { INBOX_KEY, folderKey } from './cacheKeys';
import { useMoveMessages } from './moveApi';

describe('useMoveMessages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    models.Message.update.mockResolvedValue({ data: {} });
  });

  it('files a row: it leaves the inbox at once, joins the folder list, and writes folder + un-archive', async () => {
    const qc = makeQueryClient();
    const m = makeMessage({ mailboxId: 'mb' });
    const other = makeMessage({ mailboxId: 'mb' });
    qc.setQueryData(INBOX_KEY, [m, other]);
    qc.setQueryData(folderKey('mb', 'Receipts'), []);
    const { result } = renderHook(() => useMoveMessages(), { wrapper: queryWrapper(qc) });
    act(() => result.current.mutate({ rows: [m], to: 'Receipts' }));
    await waitFor(() => expect(qc.getQueryData(INBOX_KEY)).toEqual([other]));
    expect(qc.getQueryData(folderKey('mb', 'Receipts'))).toEqual([
      { ...m, folder: 'Receipts', archivedAt: null },
    ]);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(models.Message.update).toHaveBeenCalledWith({
      id: m.id,
      folder: 'Receipts',
      archivedAt: null,
    });
  });

  it('sends a filed row back to the inbox, and leaves an uncached target alone', async () => {
    const qc = makeQueryClient();
    const filed = makeMessage({ mailboxId: 'mb', folder: 'Receipts' });
    qc.setQueryData(folderKey('mb', 'Receipts'), [filed]);
    const { result } = renderHook(() => useMoveMessages(), { wrapper: queryWrapper(qc) });
    act(() => result.current.mutate({ rows: [filed], to: null }));
    await waitFor(() => expect(qc.getQueryData(folderKey('mb', 'Receipts'))).toEqual([]));
    expect(qc.getQueryData(INBOX_KEY)).toBeUndefined();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });

  it('puts every list back when the write fails', async () => {
    const qc = makeQueryClient();
    const m = makeMessage({ mailboxId: 'mb' });
    qc.setQueryData(INBOX_KEY, [m]);
    qc.setQueryData(folderKey('mb', 'Travel'), []);
    models.Message.update.mockResolvedValue({ data: null, errors: [{ message: 'nope' }] });
    const { result } = renderHook(() => useMoveMessages(), { wrapper: queryWrapper(qc) });
    act(() => result.current.mutate({ rows: [m], to: 'Travel' }));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(qc.getQueryData(INBOX_KEY)).toEqual([m]);
    expect(qc.getQueryData(folderKey('mb', 'Travel'))).toEqual([]);
  });
});
