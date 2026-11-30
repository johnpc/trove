import type { QueryClient } from '@tanstack/react-query';

/** Row-scoped rollback for optimistic list writes. A snapshot restore would also
 * undo every other optimistic change made while a write was in flight (a sweep
 * of twelve rows reappearing because one unrelated swipe failed twenty seconds
 * later); these put back exactly the rows a write touched and nothing else. */

/** A row with an id: what every list in Trove holds. */
interface Row {
  id: string;
}

/** The rows with these ids as they stand now (absent ids are simply absent). */
export function rowsOf<T extends Row>(list: T[] | undefined, ids: string[]): T[] {
  const want = new Set(ids);
  return (list ?? []).filter((r) => want.has(r.id));
}

/** Restore exactly `ids`: rows that existed come back as they were, rows that
 * did not are removed; everything else in the list is left alone. */
export function putBack<T extends Row>(
  qc: QueryClient,
  key: readonly string[],
  ids: string[],
  before: T[],
  order: (list: T[]) => T[] = (list) => list,
) {
  qc.setQueryData<T[]>(key, (list) => {
    if (!list) return list;
    const drop = new Set(ids);
    const kept = list.filter((r) => !drop.has(r.id));
    return order([...kept, ...before]);
  });
}
