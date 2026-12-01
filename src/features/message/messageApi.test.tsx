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

  it('opens from the inbox row at once, fetches the body, and tracks later patches', async () => {
    const qc = makeQueryClient();
    const m = makeMessage({ body: '' });
    models.Message.get.mockResolvedValue({ data: { ...m, body: 'the whole letter' } });
    qc.setQueryData(INBOX_KEY, [m]);
    const { result } = renderHook(() => useMessage(m.id), { wrapper: queryWrapper(qc) });
    // The row is enough to open the page; list reads carry no body.
    expect(result.current.message).toEqual(m);
    expect(result.current.isLoading).toBe(false);
    await waitFor(() => expect(result.current.message?.body).toBe('the whole letter'));
    // The row's triage state stays live over the fetched body.
    qc.setQueryData(INBOX_KEY, [{ ...m, kept: true }]);
    await waitFor(() => expect(result.current.message?.kept).toBe(true));
    expect(result.current.message?.body).toBe('the whole letter');
  });

  it('fetches when the row is not cached', async () => {
    const m = makeMessage();
    models.Message.get.mockResolvedValue({ data: m });
    const { result } = renderHook(() => useMessage(m.id), { wrapper: queryWrapper() });
    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.message).toEqual(m));
  });
});
