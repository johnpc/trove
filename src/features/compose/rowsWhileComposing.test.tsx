import { renderHook } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import type { Location } from 'react-router-dom';
import { useRowsWhileComposing } from './rowsWhileComposing';

const at = (search: string): Location => ({
  pathname: '/inbox',
  search,
  hash: '',
  state: null,
  key: 'k',
});

describe('useRowsWhileComposing', () => {
  it('marks the quoted row and records a tapped row without dropping the draft', () => {
    const { result } = renderHook(() =>
      useRowsWhileComposing(at('?mailbox=a&compose=1&mode=reply&quote=q1')),
    );
    expect(result.current.quoteId).toBe('q1');
    expect(result.current.rowWhileComposing('m9')).toBe(
      '/inbox?mailbox=a&compose=1&mode=reply&quote=q1&m=m9',
    );
  });
});
