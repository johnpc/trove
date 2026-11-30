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
  })),
}));
vi.mock('./useMessageView', () => view);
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
});
