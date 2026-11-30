import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import type { InboxMessage } from '../inbox/triage';

const state = vi.hoisted(() => ({
  message: null as InboxMessage | null,
  isLoading: false,
  isError: false,
  refetch: vi.fn(),
}));
const actions = vi.hoisted(() => ({
  markSeen: vi.fn(),
  markRead: vi.fn(),
  toggleKept: vi.fn(),
  archiveMany: vi.fn(),
}));
vi.mock('./messageApi', () => ({ useMessage: () => state }));
vi.mock('../inbox/useTriageActions', () => ({ useTriageActions: () => actions }));
const folders = vi.hoisted(() => ({
  data: [
    { id: 'f1', mailboxId: 'mb1', externalId: 'Receipts', name: 'Receipts' },
    { id: 'f2', mailboxId: 'other', externalId: 'Elsewhere', name: 'Elsewhere' },
  ],
}));
const move = vi.hoisted(() => vi.fn());
vi.mock('../inbox/folderApi', async (orig) => ({
  ...(await orig<typeof import('../inbox/folderApi')>()),
  useFolders: () => folders,
}));
vi.mock('../inbox/useMove', () => ({ useMove: () => move }));
const restoreOne = vi.hoisted(() => ({ mutate: vi.fn() }));
vi.mock('../inbox/archiveApi', () => ({ useRestoreFromArchive: () => restoreOne }));
vi.mock('../shell/toastBus', () => ({ showToast: vi.fn() }));
vi.mock('../settings/mailboxApi', () => ({
  useMailboxes: () => ({ data: [{ id: 'mb1', address: 'me@trove.demo' }], isLoading: false }),
}));

import { useMessageView } from './useMessageView';

describe('useMessageView', () => {
  beforeEach(() => vi.clearAllMocks());

  it('marks seen + read on open; keep toggles; archive archives then hands back', () => {
    const m = makeMessage();
    state.message = m;
    const done = vi.fn();
    const { result } = renderHook(() => useMessageView(m.id, done));
    expect(actions.markSeen).toHaveBeenCalledWith(m);
    expect(actions.markRead).toHaveBeenCalledWith(m);
    act(() => result.current.keep());
    expect(actions.toggleKept).toHaveBeenCalledWith(m);
    act(() => result.current.archive());
    expect(actions.archiveMany).toHaveBeenCalledWith([m]);
    expect(done).toHaveBeenCalled();
  });

  it('knows every address we own, and whether anyone else was on the thread', () => {
    state.message = makeMessage({ to: 'Me <me@trove.demo>', cc: 'me@trove.demo' });
    expect(renderHook(() => useMessageView('m', vi.fn())).result.current.canReplyAll).toBe(false);
    state.message = makeMessage({ to: 'Me <me@trove.demo>, Ann <ann@c.org>' });
    const { result } = renderHook(() => useMessageView('m', vi.fn()));
    expect(result.current.canReplyAll).toBe(true);
    expect(result.current.selves).toEqual(['me@trove.demo']);
  });

  it('offers only the message mailbox folders, and moving hands back like an archive', () => {
    const m = makeMessage({ mailboxId: 'mb1' });
    state.message = m;
    const done = vi.fn();
    const { result } = renderHook(() => useMessageView(m.id, done));
    expect(result.current.folders.map((f) => f.name)).toEqual(['Receipts']);
    act(() => result.current.moveTo(result.current.folders[0]));
    expect(move).toHaveBeenCalledWith([m], folders.data[0]);
    expect(done).toHaveBeenCalled();
  });

  it('does nothing without a message', () => {
    state.message = null;
    const done = vi.fn();
    const { result } = renderHook(() => useMessageView('x', done));
    expect(result.current.status).toBe('empty');
    act(() => {
      result.current.keep();
      result.current.archive();
    });
    expect(actions.archiveMany).not.toHaveBeenCalled();
    expect(done).not.toHaveBeenCalled();
  });

  it('marks read once per mount, however often it re-renders', () => {
    const m = makeMessage();
    state.message = m;
    const { rerender } = renderHook(() => useMessageView(m.id, vi.fn()));
    expect(actions.markRead).toHaveBeenCalledTimes(1);
    rerender();
    // A "mark unread" on this screen must not be undone by a re-render.
    state.message = { ...m, read: false };
    rerender();
    expect(actions.markRead).toHaveBeenCalledTimes(1);
  });

  it('restore brings an archived message back and hands control to the host', () => {
    const m = makeMessage({ archivedAt: 't' });
    state.message = m;
    const done = vi.fn();
    const { result } = renderHook(() => useMessageView(m.id, done));
    act(() => result.current.restore());
    expect(restoreOne.mutate).toHaveBeenCalledWith(m);
    expect(done).toHaveBeenCalled();
  });
});
