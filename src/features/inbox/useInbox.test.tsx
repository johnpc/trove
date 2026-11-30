import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import type { InboxMessage } from './triage';

const query = vi.hoisted(() => ({
  data: undefined as InboxMessage[] | undefined,
  isLoading: true,
  isError: false,
  refetch: vi.fn(),
}));
const actions = vi.hoisted(() => ({
  markSeen: vi.fn(),
  toggleKept: vi.fn(),
  archiveMany: vi.fn(),
}));
vi.mock('./inboxApi', () => ({ useInboxMessages: () => query }));
vi.mock('./useTriageActions', () => ({ useTriageActions: () => actions }));
const seenSet = vi.hoisted(() => ({ ids: new Set<string>() }));
vi.mock('./seenSession', () => ({ useSeen: () => seenSet.ids }));

import { useInbox } from './useInbox';

describe('useInbox', () => {
  const seen = makeMessage();
  const kept = makeMessage({ kept: true });
  const fresh = makeMessage();

  beforeEach(() => {
    vi.clearAllMocks();
    query.data = [seen, kept, fresh];
    seenSet.ids = new Set([seen.id, kept.id]);
    query.isLoading = false;
  });

  it('exposes the list, the sweep targets, and loading flags', () => {
    const { result } = renderHook(() => useInbox());
    expect(result.current.messages).toHaveLength(3);
    expect(result.current.pending).toEqual([seen]);
    expect(result.current.status).toBe('ready');
  });

  it('kept mode shows only kept rows', () => {
    const { result } = renderHook(() => useInbox('kept'));
    expect(result.current.messages).toEqual([kept]);
  });

  it('routes id-based actions to the matching message and ignores unknown ids', () => {
    const { result } = renderHook(() => useInbox());
    act(() => result.current.markSeen(fresh.id));
    expect(actions.markSeen).toHaveBeenCalledWith(fresh);
    act(() => result.current.toggleKept(seen.id));
    expect(actions.toggleKept).toHaveBeenCalledWith(seen);
    act(() => result.current.archive(kept.id));
    expect(actions.archiveMany).toHaveBeenCalledWith([kept]);
    act(() => result.current.archive('nope'));
    expect(actions.archiveMany).toHaveBeenCalledTimes(1);
  });

  it('sweep archives exactly the pending set', () => {
    const { result } = renderHook(() => useInbox());
    act(() => result.current.sweep());
    expect(actions.archiveMany).toHaveBeenCalledWith([seen]);
  });

  it('reports loading, then empty, from the load machine', () => {
    query.data = undefined;
    query.isLoading = true;
    const { result } = renderHook(() => useInbox());
    expect(result.current.messages).toEqual([]);
    expect(result.current.status).toBe('loading');
    query.isLoading = false;
    query.data = [];
    expect(renderHook(() => useInbox()).result.current.status).toBe('empty');
  });
});
