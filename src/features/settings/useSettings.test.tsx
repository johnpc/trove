import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

const signOut = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const navigate = vi.hoisted(() => vi.fn());
vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ email: 'a@b.com', signOut }) }));
vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));
vi.mock('./mailboxApi', () => ({ useMailboxes: () => ({ data: [], isLoading: false }) }));

import { useSettings } from './useSettings';

describe('useSettings', () => {
  it('exposes the email and signs out to welcome', async () => {
    const { result } = renderHook(() => useSettings());
    expect(result.current.email).toBe('a@b.com');
    await act(() => result.current.signOut());
    expect(signOut).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith('/welcome', { replace: true });
  });
});
