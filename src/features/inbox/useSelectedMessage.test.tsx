import { act, renderHook } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useSelectedMessage } from './useSelectedMessage';

const wrap = (entry: string) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return <MemoryRouter initialEntries={[entry]}>{children}</MemoryRouter>;
  };

describe('useSelectedMessage', () => {
  it('reads ?m=, builds row links that keep the mailbox filter, and clears', () => {
    const { result } = renderHook(() => ({ sel: useSelectedMessage(), loc: useLocation() }), {
      wrapper: wrap('/inbox?mailbox=a&m=m1'),
    });
    expect(result.current.sel.selected).toBe('m1');
    expect(result.current.sel.hrefFor('m2')).toBe('/inbox?mailbox=a&m=m2');
    act(() => result.current.sel.clear());
    expect(result.current.loc.search).toBe('?mailbox=a');
    expect(result.current.sel.selected).toBeNull();
    act(() => result.current.sel.clear());
    expect(result.current.loc.search).toBe('?mailbox=a'); // only ?m= is ours to clear
  });
});
