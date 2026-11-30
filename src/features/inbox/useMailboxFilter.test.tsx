import { act, renderHook } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import { useMailboxFilter } from './useMailboxFilter';

const wrap =
  (initial: string) =>
  ({ children }: { children: React.ReactNode }) => (
    <MemoryRouter initialEntries={[initial]}>{children}</MemoryRouter>
  );

describe('useMailboxFilter', () => {
  it('reads the mailbox from the URL and writes it back with replace', () => {
    const { result } = renderHook(() => ({ f: useMailboxFilter(), loc: useLocation() }), {
      wrapper: wrap('/inbox?mailbox=mb2'),
    });
    expect(result.current.f.selected).toBe('mb2');
    act(() => result.current.f.select('mb9'));
    expect(result.current.loc.search).toBe('?mailbox=mb9');
    act(() => result.current.f.select(null));
    expect(result.current.loc.search).toBe('');
    expect(result.current.f.selected).toBeNull();
  });
});
