import { QueryClient } from '@tanstack/react-query';
import { describe, it, expect } from 'vitest';
import { putBack, rowsOf } from './listMutation';

const KEY = ['things'] as const;
type R = { id: string; n: number };
const byN = (list: R[]) => [...list].sort((a, b) => a.n - b.n);

describe('row-scoped rollback', () => {
  it('rowsOf picks exactly the asked rows, absent ids simply absent', () => {
    expect(
      rowsOf<R>(
        [
          { id: 'a', n: 1 },
          { id: 'b', n: 2 },
        ],
        ['b', 'zzz'],
      ),
    ).toEqual([{ id: 'b', n: 2 }]);
    expect(rowsOf<R>(undefined, ['a'])).toEqual([]);
  });

  it('putBack restores the touched rows and leaves every other change alone', () => {
    const qc = new QueryClient();
    // Before: a, b, c. The failed write removed a; meanwhile b was changed and d arrived.
    qc.setQueryData<R[]>(KEY, [
      { id: 'b', n: 20 },
      { id: 'c', n: 3 },
      { id: 'd', n: 4 },
    ]);
    putBack<R>(qc, KEY, ['a'], [{ id: 'a', n: 1 }], byN);
    expect(qc.getQueryData(KEY)).toEqual([
      { id: 'a', n: 1 },
      { id: 'c', n: 3 },
      { id: 'd', n: 4 },
      { id: 'b', n: 20 },
    ]);
    // A row the write had inserted (absent before) is removed again.
    putBack<R>(qc, KEY, ['d'], [], byN);
    expect((qc.getQueryData<R[]>(KEY) ?? []).map((r) => r.id)).toEqual(['a', 'c', 'b']);
    // An unloaded cache stays unloaded.
    putBack<R>(qc, ['other'], ['a'], [{ id: 'a', n: 1 }]);
    expect(qc.getQueryData(['other'])).toBeUndefined();
  });
});
