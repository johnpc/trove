import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { makeQueryClient, queryWrapper } from '../../test/queryWrapper';

const queries = vi.hoisted(() => ({ searchMail: vi.fn() }));
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { queries },
}));

import { ARCHIVE_KEY, folderKey, INBOX_KEY, searchKey } from './cacheKeys';
import { mergeHits, searchMail, useServerSearch } from './searchApi';

describe('searchMail', () => {
  beforeEach(() => vi.clearAllMocks());

  it('asks the server for the words in one mailbox or all, and shapes the rows', async () => {
    const row = makeMessage({ id: 'r1' });
    queries.searchMail.mockResolvedValue({ data: [{ ...row, body: null, bodyHtml: null }, null] });
    const out = await searchMail('grandma pie', 'mb1');
    expect(queries.searchMail).toHaveBeenCalledWith({ query: 'grandma pie', mailboxId: 'mb1' });
    expect(out).toEqual([expect.objectContaining({ id: 'r1', body: '', bodyHtml: null })]);
    await searchMail('x', null);
    expect(queries.searchMail).toHaveBeenLastCalledWith({ query: 'x', mailboxId: undefined });
  });

  it('throws on GraphQL errors, so react-query can say the server did not answer', async () => {
    queries.searchMail.mockResolvedValue({ data: null, errors: [{ message: 'timeout' }] });
    await expect(searchMail('x', null)).rejects.toThrow('timeout');
  });
});

describe('mergeHits', () => {
  it('adds a found row to the loaded list it belongs to, never twice, never to an unloaded one', () => {
    const qc = makeQueryClient();
    const held = makeMessage({ id: 'held' });
    qc.setQueryData(INBOX_KEY, [held]);
    qc.setQueryData(folderKey('mb1', 'Label_3'), []);
    const inbox = makeMessage({ id: 'new-inbox' });
    const archived = makeMessage({ id: 'new-arch', archivedAt: '2026-01-01T00:00:00Z' });
    const filed = makeMessage({ id: 'new-filed', mailboxId: 'mb1', folder: 'Label_3' });
    mergeHits(qc, [held, inbox, archived, filed]);
    expect(qc.getQueryData(INBOX_KEY)).toEqual([held, inbox]);
    expect(qc.getQueryData(ARCHIVE_KEY)).toBeUndefined();
    expect(qc.getQueryData(folderKey('mb1', 'Label_3'))).toEqual([filed]);
  });
});

describe('useServerSearch', () => {
  beforeEach(() => vi.clearAllMocks());

  it('asks once the typing pauses, from two characters, and hands back the hits', async () => {
    const hit = makeMessage({ id: 'h1' });
    queries.searchMail.mockResolvedValue({ data: [hit] });
    const qc = makeQueryClient();
    const { result, rerender } = renderHook(({ q }) => useServerSearch('inbox', q, null), {
      wrapper: queryWrapper(qc),
      initialProps: { q: 'g' as string | null },
    });
    expect(result.current.searching).toBe(false);
    expect(result.current.hits).toEqual([]);
    rerender({ q: 'grandma' });
    expect(result.current.settling).toBe(true);
    await waitFor(() =>
      expect(result.current.hits).toEqual([expect.objectContaining({ id: 'h1' })]),
    );
    expect(queries.searchMail).toHaveBeenCalledTimes(1);
    expect(result.current.settling).toBe(false);
    expect(qc.getQueryData(searchKey(null, 'grandma'))).toHaveLength(1);
    // Cleared: nothing is asked, nothing is shown.
    act(() => rerender({ q: null }));
    expect(result.current.hits).toEqual([]);
  });

  it('reports a server that did not answer', async () => {
    queries.searchMail.mockResolvedValue({ data: null, errors: [{ message: 'down' }] });
    const { result } = renderHook(() => useServerSearch('inbox', 'pie', 'mb1'), {
      wrapper: queryWrapper(makeQueryClient()),
    });
    await waitFor(() => expect(result.current.failed).toBe(true));
    expect(result.current.hits).toEqual([]);
  });
});
