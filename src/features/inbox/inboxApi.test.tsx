import { renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { queryWrapper } from '../../test/queryWrapper';

const models = vi.hoisted(() => ({ Message: { list: vi.fn(), update: vi.fn() } }));
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { models },
}));

import { listInbox, patchMessage, useInboxMessages } from './inboxApi';

describe('inboxApi', () => {
  beforeEach(() => vi.clearAllMocks());

  it('listInbox walks every page, filters archived, and sorts newest first', async () => {
    const old = makeMessage({ receivedAt: '2026-11-01T00:00:00Z' });
    const recent = makeMessage({ receivedAt: '2026-11-20T00:00:00Z' });
    models.Message.list
      .mockResolvedValueOnce({ data: [old], nextToken: 't2' })
      .mockResolvedValueOnce({ data: [recent], nextToken: null });
    const out = await listInbox();
    expect(out.map((m) => m.id)).toEqual([recent.id, old.id]);
    expect(models.Message.list).toHaveBeenCalledTimes(2);
    expect(models.Message.list.mock.calls[0][0].filter).toEqual({
      archivedAt: { attributeExists: false },
    });
    expect(models.Message.list.mock.calls[1][0].nextToken).toBe('t2');
  });

  it('throws when the list carries GraphQL errors', async () => {
    models.Message.list.mockResolvedValue({ data: [], errors: [{ message: 'Unauthorized' }] });
    await expect(listInbox()).rejects.toThrow('Unauthorized');
  });

  it('patchMessage forwards id + fields and surfaces errors', async () => {
    models.Message.update.mockResolvedValue({ data: {} });
    await patchMessage('m1', { kept: true });
    expect(models.Message.update).toHaveBeenCalledWith({ id: 'm1', kept: true });
    models.Message.update.mockResolvedValue({ data: null, errors: [{ message: 'denied' }] });
    await expect(patchMessage('m1', { read: true })).rejects.toThrow('denied');
  });

  it('useInboxMessages exposes the list through react-query', async () => {
    const m = makeMessage();
    models.Message.list.mockResolvedValue({ data: [m], nextToken: null });
    const { result } = renderHook(() => useInboxMessages(), { wrapper: queryWrapper() });
    await waitFor(() => expect(result.current.data).toEqual([m]));
  });
});
