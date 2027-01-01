import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeQueryClient, queryWrapper } from '../../test/queryWrapper';
import { MAILBOXES_KEY } from '../settings/mailboxApi';

const data = vi.hoisted(() => ({ syncNow: vi.fn() }));
vi.mock('../../lib/dataClient', () => ({
  dataClient: { mutations: data },
  unwrap: (r: { data: number | null; errors?: { message: string }[] }) => {
    if (r.errors?.length) throw new Error(r.errors.map((e) => e.message).join('; '));
    return r.data;
  },
}));

import { syncNow, useCheckForMail } from './checkForMail';

describe('checkForMail', () => {
  beforeEach(() => vi.clearAllMocks());

  it('syncNow answers how many arrived, 0 when the server says nothing', async () => {
    data.syncNow.mockResolvedValue({ data: 3 });
    expect(await syncNow()).toBe(3);
    data.syncNow.mockResolvedValue({ data: null });
    expect(await syncNow()).toBe(0);
  });

  it('asks the server first, then reads the list and the mailboxes', async () => {
    const order: string[] = [];
    data.syncNow.mockImplementation(async () => {
      order.push('sync');
      return { data: 1 };
    });
    const refetch = vi.fn(async () => order.push('refetch'));
    const client = makeQueryClient();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const { result } = renderHook(() => useCheckForMail(refetch), {
      wrapper: queryWrapper(client),
    });
    expect(result.current.pending).toBe(false);
    await act(() => result.current.run());
    expect(order).toEqual(['sync', 'refetch']);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: MAILBOXES_KEY });
    expect(result.current.pending).toBe(false);
  });

  it('still reads the list when the check fails, and does not throw', async () => {
    data.syncNow.mockResolvedValue({ data: null, errors: [{ message: 'Mailbox busy' }] });
    const refetch = vi.fn(async () => undefined);
    const { result } = renderHook(() => useCheckForMail(refetch), { wrapper: queryWrapper() });
    await expect(act(() => result.current.run())).resolves.toBeUndefined();
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
