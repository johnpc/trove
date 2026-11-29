import { renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { makeQueryClient, queryWrapper } from '../../test/queryWrapper';
import { INBOX_KEY } from '../inbox/inboxApi';

const models = vi.hoisted(() => ({ Message: { get: vi.fn() } }));
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { models },
}));

import { getMessage, useMessage } from './messageApi';

describe('messageApi', () => {
  beforeEach(() => vi.clearAllMocks());

  it('getMessage unwraps the record', async () => {
    const m = makeMessage();
    models.Message.get.mockResolvedValue({ data: m });
    expect(await getMessage(m.id)).toEqual(m);
    expect(models.Message.get).toHaveBeenCalledWith({ id: m.id });
  });

  it('serves from the inbox cache without fetching, and tracks later patches', async () => {
    const qc = makeQueryClient();
    const m = makeMessage();
    qc.setQueryData(INBOX_KEY, [m]);
    const { result } = renderHook(() => useMessage(m.id), { wrapper: queryWrapper(qc) });
    expect(result.current.message).toEqual(m);
    expect(result.current.isLoading).toBe(false);
    expect(models.Message.get).not.toHaveBeenCalled();
    qc.setQueryData(INBOX_KEY, [{ ...m, kept: true }]);
    await waitFor(() => expect(result.current.message?.kept).toBe(true));
  });

  it('fetches when the row is not cached', async () => {
    const m = makeMessage();
    models.Message.get.mockResolvedValue({ data: m });
    const { result } = renderHook(() => useMessage(m.id), { wrapper: queryWrapper() });
    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.message).toEqual(m));
  });
});
