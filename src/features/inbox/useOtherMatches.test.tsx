import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { InboxMessage } from './triage';
import { useOtherMatches } from './useOtherMatches';

const calls = vi.hoisted(() => [] as boolean[]);
const rows = [
  { id: 'a', fromName: 'Mom', fromAddress: 'mom@x.io', subject: 'Photos', snippet: '' },
  { id: 'b', fromName: 'Jira', fromAddress: 'j@x.io', subject: 'Ticket', snippet: '' },
] as InboxMessage[];
vi.mock('./archiveApi', () => ({
  useArchivedMessages: (enabled: boolean) => {
    calls.push(enabled);
    return { data: enabled ? rows : undefined };
  },
}));

describe('useOtherMatches', () => {
  it('counts what the words find in the Archive and links there', () => {
    const { result } = renderHook(() => useOtherMatches('inbox', 'mom', new Set()));
    expect(result.current.count).toBe(1);
    expect(result.current.href).toBe('/archive?q=mom');
  });

  it('asks for nothing until there is something to search for', () => {
    calls.length = 0;
    expect(renderHook(() => useOtherMatches('inbox', '', new Set())).result.current.count).toBe(0);
    expect(renderHook(() => useOtherMatches('inbox', 'm', new Set())).result.current.count).toBe(0);
    expect(calls).toEqual([false, false]);
  });

  it('says nothing while the Archive IS the list being searched', () => {
    calls.length = 0;
    expect(
      renderHook(() => useOtherMatches('archive', 'mom', new Set())).result.current.count,
    ).toBe(0);
    expect(calls).toEqual([false]);
  });

  it('leaves out archive matches the list already shows (the server found them)', () => {
    const { result } = renderHook(() => useOtherMatches('inbox', 'mom', new Set(['a'])));
    expect(result.current.count).toBe(0);
  });
});
