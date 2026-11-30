import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { makeMessage } from '../../test/fixtures';

const navigate = vi.hoisted(() => vi.fn());
const view = vi.hoisted(() => ({
  useMessageView: vi.fn((_id: string, onArchived: () => void) => ({
    message: makeMessage(),
    status: 'ready' as const,
    refetch: vi.fn(),
    keep: vi.fn(),
    archive: onArchived,
    reopen: vi.fn(),
  })),
}));
vi.mock('./useMessageView', () => view);
// Ionic's page events need a router; the hook under test only passes a callback.
vi.mock('@ionic/react', () => ({ useIonViewWillEnter: (cb: () => void) => cb() }));
vi.mock('react-router-dom', () => ({
  useNavigate: () => navigate,
  useParams: () => ({ id: 'm1' }),
}));

import { useMessageDetail } from './useMessageDetail';

describe('useMessageDetail', () => {
  it('reads the id from the route and returns to the inbox after an archive', () => {
    const { result } = renderHook(() => useMessageDetail());
    expect(view.useMessageView).toHaveBeenCalledWith('m1', expect.any(Function));
    act(() => result.current.archive());
    expect(navigate).toHaveBeenCalledWith('/inbox', { replace: true });
  });

  it('returns to the folder (or the Archive) a message was opened from', () => {
    view.useMessageView.mockImplementationOnce((_id, onArchived) => ({
      message: makeMessage({ mailboxId: 'mb', folder: 'Travel/2026' }),
      status: 'ready' as const,
      refetch: vi.fn(),
      keep: vi.fn(),
      archive: onArchived,
      reopen: vi.fn(),
    }));
    const { result } = renderHook(() => useMessageDetail());
    act(() => result.current.archive());
    expect(navigate).toHaveBeenLastCalledWith('/folder/mb/Travel%2F2026', { replace: true });
  });
});
