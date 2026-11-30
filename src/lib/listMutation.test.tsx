import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { makeQueryClient, queryWrapper } from '../test/queryWrapper';
import { useListMutation } from './listMutation';

const KEY = ['things'] as const;

describe('useListMutation', () => {
  it('applies the change to the cache BEFORE the network resolves', async () => {
    const qc = makeQueryClient();
    qc.setQueryData(KEY, ['a']);
    let resolve: () => void = () => {};
    const mutationFn = vi.fn((_v: string) => new Promise<void>((r) => (resolve = r)));
    const { result } = renderHook(
      () => useListMutation<string, string>(KEY, mutationFn, (list, v) => [...(list ?? []), v]),
      { wrapper: queryWrapper(qc) },
    );
    act(() => result.current.mutate('b'));
    await waitFor(() => expect(qc.getQueryData(KEY)).toEqual(['a', 'b']));
    await waitFor(() => expect(mutationFn.mock.calls[0]?.[0]).toBe('b'));
    resolve();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(qc.getQueryData(KEY)).toEqual(['a', 'b']); // no invalidate-refetch
  });

  it('rolls the cache back when the write fails', async () => {
    const qc = makeQueryClient();
    qc.setQueryData(KEY, ['a']);
    const { result } = renderHook(
      () =>
        useListMutation<string, string>(
          KEY,
          () => Promise.reject(new Error('nope')),
          (list, v) => [...(list ?? []), v],
        ),
      { wrapper: queryWrapper(qc) },
    );
    act(() => result.current.mutate('b'));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(qc.getQueryData(KEY)).toEqual(['a']);
  });

  it('a failure with nothing cached leaves the cache untouched', async () => {
    const qc = makeQueryClient();
    const { result } = renderHook(
      () =>
        useListMutation<string, string>(
          KEY,
          () => Promise.reject(new Error('nope')),
          (list, v) => [...(list ?? []), v],
        ),
      { wrapper: queryWrapper(qc) },
    );
    act(() => result.current.mutate('b'));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(qc.getQueryData(KEY)).toEqual(['b']);
  });

  it('starts from an empty list when nothing is cached yet', async () => {
    const qc = makeQueryClient();
    const { result } = renderHook(
      () =>
        useListMutation<string, string>(
          KEY,
          async () => {},
          (list, v) => [...(list ?? []), v],
        ),
      { wrapper: queryWrapper(qc) },
    );
    act(() => result.current.mutate('z'));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(qc.getQueryData(KEY)).toEqual(['z']);
  });

  it('survives a list refetch that is in flight when the change is made', async () => {
    const qc = makeQueryClient();
    qc.setQueryData(KEY, ['a']);
    // A slow refetch is running (the sidebar mounting on a tablet, say)…
    let finish: (v: string[]) => void = () => {};
    void qc.fetchQuery({
      queryKey: KEY,
      queryFn: () => new Promise<string[]>((r) => (finish = r)),
      staleTime: 0,
    });
    const { result } = renderHook(
      () =>
        useListMutation<string, string>(
          KEY,
          async () => undefined,
          (list, v) => [...(list ?? []), v],
        ),
      { wrapper: queryWrapper(qc) },
    );
    act(() => result.current.mutate('b'));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    // …and its cancellation must not have reverted the optimistic row.
    expect(qc.getQueryData(KEY)).toEqual(['a', 'b']);
    finish(['stale']);
  });
});
