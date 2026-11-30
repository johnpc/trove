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
});
