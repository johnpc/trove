import { renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { queryWrapper } from '../../test/queryWrapper';

const models = vi.hoisted(() => ({ Message: { list: vi.fn(), update: vi.fn() } }));
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { models },
}));

import { INBOX_KEY, listInbox, patchMessage, useInboxMessages } from './inboxApi';
import { ARCHIVE_KEY, listArchived } from './archiveApi';
import { useTriageActions } from './useTriageActions';
import { act } from '@testing-library/react';
import { makeQueryClient } from '../../test/queryWrapper';
import { getSeen, markSeen } from './seenSession';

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
    // The inbox proper: nothing archived, nothing filed in a folder.
    expect(models.Message.list.mock.calls[0][0].filter).toEqual({
      archivedAt: { attributeExists: false },
      folder: { attributeExists: false },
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
    // A list row says bodyHtml: null outright (list reads carry no bodies).
    await waitFor(() => expect(result.current.data).toEqual([{ ...m, bodyHtml: null }]));
  });

  it('listArchived asks for archived rows only', async () => {
    models.Message.list.mockResolvedValue({ data: [], nextToken: null });
    await listArchived();
    expect(models.Message.list.mock.calls[0][0].filter).toEqual({
      archivedAt: { attributeExists: true },
    });
  });

  // The Archive's Restore is the same write Undo makes (useRestoreMessages),
  // reached through useTriageActions.restoreMany: one path, the ledger, and a
  // rollback of only its own rows.
  it('restoreMany moves the row across both caches at once and rolls only it back on failure', async () => {
    const qc = makeQueryClient();
    const gone = makeMessage({
      archivedAt: '2026-11-29T00:00:00Z',
      receivedAt: '2026-11-10T00:00:00Z',
    });
    const other = makeMessage({ receivedAt: '2026-11-20T00:00:00Z' });
    qc.setQueryData(ARCHIVE_KEY, [gone]);
    qc.setQueryData(INBOX_KEY, [other]);
    models.Message.update.mockResolvedValue({ data: {} });
    markSeen(gone.id);
    const { result } = renderHook(() => useTriageActions(), { wrapper: queryWrapper(qc) });
    act(() => result.current.restoreMany([gone]));
    await waitFor(() => expect(models.Message.update).toHaveBeenCalled());
    expect(getSeen().has(gone.id)).toBe(false); // back as unseen, like Undo
    expect(qc.getQueryData(ARCHIVE_KEY)).toEqual([]);
    expect(
      (qc.getQueryData(INBOX_KEY) as { id: string; archivedAt: string | null }[]).map((m) => [
        m.id,
        m.archivedAt,
      ]),
    ).toEqual([
      [other.id, null],
      [gone.id, null],
    ]);
    expect(models.Message.update).toHaveBeenCalledWith(
      expect.objectContaining({ id: gone.id, archivedAt: null }),
    );
    qc.setQueryData(ARCHIVE_KEY, [gone]);
    qc.setQueryData(INBOX_KEY, [other]);
    models.Message.update.mockResolvedValue({ data: null, errors: [{ message: 'denied' }] });
    act(() => result.current.restoreMany([gone]));
    await waitFor(() => expect(qc.getQueryData(ARCHIVE_KEY)).toEqual([gone]));
    expect(qc.getQueryData(INBOX_KEY)).toEqual([other]);
  });
});
