import { renderHook } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { makeQueryClient, queryWrapper } from '../../test/queryWrapper';
import { INBOX_KEY } from '../inbox/inboxApi';
import { useAdjacent } from './useAdjacent';

describe('useAdjacent', () => {
  it('names the messages either side in the inbox; null at the ends and off the list', () => {
    const qc = makeQueryClient();
    const [a, b, c] = [
      makeMessage({ id: 'a' }),
      makeMessage({ id: 'b' }),
      makeMessage({ id: 'c' }),
    ];
    qc.setQueryData(INBOX_KEY, [a, b, c]);
    const at = (id: string) =>
      renderHook(() => useAdjacent(id), { wrapper: queryWrapper(qc) }).result.current;
    expect(at('b')).toEqual({ prev: 'a', next: 'c' });
    expect(at('a')).toEqual({ prev: null, next: 'b' });
    expect(at('c')).toEqual({ prev: 'b', next: null });
    expect(at('zz')).toEqual({ prev: null, next: null });
  });
});
