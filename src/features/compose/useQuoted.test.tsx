import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { makeQueryClient, queryWrapper } from '../../test/queryWrapper';

const fetched = vi.hoisted(() => ({ getMessage: vi.fn() }));
vi.mock('../message/messageApi', async (orig) => ({
  ...(await orig<typeof import('../message/messageApi')>()),
  getMessage: fetched.getMessage,
}));

import { INBOX_KEY } from '../inbox/inboxApi';
import { useQuoted } from './useQuoted';

describe('useQuoted', () => {
  it('has nothing to wait for when nothing is quoted', () => {
    const { result } = renderHook(() => useQuoted(null), { wrapper: queryWrapper() });
    expect(result.current).toMatchObject({ quoted: undefined, done: true, failed: false });
  });

  it('keeps the quoted message when the inbox cache lets go of it mid-reply', () => {
    const qc = makeQueryClient();
    const row = makeMessage({ id: 'm1', body: 'Finally got the pictures' });
    qc.setQueryData(INBOX_KEY, [row]);
    const { result, rerender } = renderHook(() => useQuoted('m1'), {
      wrapper: queryWrapper(qc),
    });
    expect(result.current.quoted?.id).toBe('m1');
    // Archived from the list beside the draft: the row leaves the cache. The
    // reply used to blank to a spinner here, mid-sentence.
    act(() => qc.setQueryData(INBOX_KEY, []));
    rerender();
    expect(result.current).toMatchObject({ done: true, failed: false });
    expect(result.current.quoted?.id).toBe('m1');
  });

  it('fetches what no cache holds, and says so when it is gone', async () => {
    fetched.getMessage.mockResolvedValueOnce(null);
    const { result } = renderHook(() => useQuoted('gone'), { wrapper: queryWrapper() });
    expect(result.current.done).toBe(false);
    await waitFor(() => expect(result.current.failed).toBe(true));
    expect(result.current.done).toBe(true);
  });
});
