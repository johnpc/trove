import { useMutation, useQueryClient } from '@tanstack/react-query';

/**
 * Optimistic mutation over a react-query LIST cache: apply the change at press
 * time, roll back on error, and NEVER invalidate-refetch on success (the read
 * path reconciles via focus/reconnect refetch). Routing every list write
 * through this keeps taps instant and immune to DynamoDB's eventual reads.
 */
export function useListMutation<V, T>(
  key: readonly string[],
  mutationFn: (v: V) => Promise<void>,
  apply: (list: T[] | undefined, v: V) => T[],
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onMutate: async (v: V) => {
      // Abort first (synchronous signal) so an in-flight stale read cannot stomp
      // us, but write the cache before awaiting so the UI flips this frame.
      const cancelled = qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<T[]>(key);
      qc.setQueryData<T[]>(key, (list) => apply(list, v));
      await cancelled;
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(key, ctx.prev);
    },
  });
}
