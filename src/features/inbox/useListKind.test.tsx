import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { useListKind } from './useListKind';

describe('useListKind', () => {
  it('reads the kind off ?f= and writes it back, with "all" as silence', () => {
    const { result } = renderHook(() => ({ ...useListKind(), search: useLocation().search }), {
      wrapper: ({ children }) => (
        <MemoryRouter initialEntries={['/inbox?f=unread']}>{children}</MemoryRouter>
      ),
    });
    expect(result.current.kind).toBe('unread');
    act(() => result.current.setKind('kept'));
    expect(result.current.kind).toBe('kept');
    expect(result.current.search).toContain('f=kept');
    act(() => result.current.setKind('all'));
    expect(result.current.kind).toBe('all');
    expect(result.current.search).not.toContain('f=');
  });
});
