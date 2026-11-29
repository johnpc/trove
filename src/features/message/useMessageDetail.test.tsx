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
  toggleKept: vi.fn(),
  archiveMany: vi.fn(),
}));
const navigate = vi.hoisted(() => vi.fn());
vi.mock('./messageApi', () => ({ useMessage: () => state }));
vi.mock('../inbox/useTriageActions', () => ({ useTriageActions: () => actions }));
vi.mock('react-router-dom', () => ({
  useNavigate: () => navigate,
  useParams: () => ({ id: 'm1' }),
}));

import { useMessageDetail } from './useMessageDetail';

describe('useMessageDetail', () => {
  beforeEach(() => vi.clearAllMocks());

  it('marks an unseen message seen on open, once', () => {
    const m = makeMessage({ seen: false });
    state.message = m;
    renderHook(() => useMessageDetail());
    expect(actions.markSeen).toHaveBeenCalledWith(m);
  });

  it('keep toggles; archive archives and returns to the inbox', () => {
    const m = makeMessage({ seen: true });
    state.message = m;
    const { result } = renderHook(() => useMessageDetail());
    expect(result.current.status).toBe('ready');
    expect(actions.markSeen).not.toHaveBeenCalled();
    act(() => result.current.keep());
    expect(actions.toggleKept).toHaveBeenCalledWith(m);
    act(() => result.current.archive());
    expect(actions.archiveMany).toHaveBeenCalledWith([m]);
    expect(navigate).toHaveBeenCalledWith('/inbox', { replace: true });
  });

  it('does nothing without a message', () => {
    state.message = null;
    const { result } = renderHook(() => useMessageDetail());
    expect(result.current.status).toBe('empty');
    act(() => {
      result.current.keep();
      result.current.archive();
    });
    expect(actions.toggleKept).not.toHaveBeenCalled();
    expect(actions.archiveMany).not.toHaveBeenCalled();
  });
});
