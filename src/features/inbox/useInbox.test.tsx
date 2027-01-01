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
  markRead: vi.fn(),
  toggleKept: vi.fn(),
  archiveMany: vi.fn(),
  restoreMany: vi.fn(),
}));
const archiveQuery = vi.hoisted(() => ({
  data: undefined as InboxMessage[] | undefined,
  isLoading: false,
  isError: false,
  refetch: vi.fn(),
}));
vi.mock('./inboxApi', () => ({ useInboxMessages: () => query }));
vi.mock('./archiveApi', () => ({ useArchivedMessages: () => archiveQuery }));
vi.mock('./useTriageActions', () => ({ useTriageActions: () => actions }));
const folderQuery = vi.hoisted(() => ({
  data: undefined as InboxMessage[] | undefined,
  isLoading: false,
  isError: false,
  refetch: vi.fn(),
}));
vi.mock('./folderApi', () => ({ useFolderMessages: () => folderQuery }));
const move = vi.hoisted(() => vi.fn());
vi.mock('./useMove', () => ({ useMove: () => move }));
const check = vi.hoisted(() => ({ run: vi.fn(async () => undefined), pending: false }));
vi.mock('./checkForMail', () => ({ useCheckForMail: () => check }));
vi.mock('react-router-dom', async (orig) => ({
  ...(await orig<typeof import('react-router-dom')>()),
  useParams: () => ({ mailboxId: 'mb1', folderId: 'Receipts' }),
}));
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

  it('opening a row is where seen and read are decided', () => {
    const { result } = renderHook(() => useInbox());
    act(() => result.current.open(fresh.id));
    expect(actions.markSeen).toHaveBeenCalledWith(fresh);
    expect(actions.markRead).toHaveBeenCalledWith(fresh);
    // Outside the inbox nothing becomes "seen": those lists are for finding.
    const archive = renderHook(() => useInbox('archive'));
    actions.markSeen.mockClear();
    act(() => archive.result.current.open(fresh.id));
    expect(actions.markSeen).not.toHaveBeenCalled();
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

  it('archive mode lists the archived query, never marks seen, and restores rows', () => {
    const gone = makeMessage({ archivedAt: '2026-11-29T00:00:00Z' });
    archiveQuery.data = [gone];
    const { result } = renderHook(() => useInbox('archive'));
    expect(result.current.messages).toEqual([gone]);
    expect(result.current.pending).toEqual([]);
    act(() => result.current.markSeen(gone.id));
    expect(actions.markSeen).not.toHaveBeenCalled();
    act(() => result.current.restore(gone.id));
    expect(actions.restoreMany).toHaveBeenCalledWith([gone]);
  });

  it('folder mode lists what is filed there; "restore" sends a row back to the inbox', () => {
    const filed = makeMessage({ folder: 'Receipts' });
    folderQuery.data = [filed];
    const { result } = renderHook(() => useInbox('folder'));
    expect(result.current.messages).toEqual([filed]);
    expect(result.current.pending).toEqual([]);
    expect(result.current.statusOf(filed)).toBe('filed');
    act(() => result.current.markSeen(filed.id));
    expect(actions.markSeen).not.toHaveBeenCalled();
    act(() => result.current.restore(filed.id));
    expect(move).toHaveBeenCalledWith([filed], null);
    expect(actions.restoreMany).not.toHaveBeenCalled();
  });

  it('filters to one mailbox when asked', () => {
    const other = makeMessage({ mailboxId: 'mb2' });
    query.data = [seen, kept, fresh, other];
    const { result } = renderHook(() => useInbox('inbox', 'mb2'));
    expect(result.current.messages).toEqual([other]);
    expect(result.current.pending).toEqual([]);
  });

  it('a search narrows the list and the sweep alike', () => {
    const { result } = renderHook(() => useInbox('inbox', null, 'nothing-matches'));
    expect(result.current.messages).toEqual([]);
    expect(result.current.pending).toEqual([]);
    expect(result.current.status).toBe('empty');
  });
});
