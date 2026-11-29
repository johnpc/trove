import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const signIn = vi.hoisted(() => vi.fn());
const navigate = vi.hoisted(() => vi.fn());
vi.mock('./useAuth', () => ({ useAuth: () => ({ signIn }) }));
vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));

import { useSignInForm } from './useSignInForm';

describe('useSignInForm', () => {
  beforeEach(() => vi.clearAllMocks());

  it('signs in and lands on the inbox', async () => {
    signIn.mockResolvedValue(undefined);
    const { result } = renderHook(() => useSignInForm());
    act(() => {
      result.current.setEmail('a@b.com');
      result.current.setPassword('pw');
    });
    await act(() => result.current.submit());
    expect(signIn).toHaveBeenCalledWith('a@b.com', 'pw');
    expect(navigate).toHaveBeenCalledWith('/inbox', { replace: true });
  });

  it('surfaces the failure and stays put', async () => {
    signIn.mockRejectedValue(new Error('bad creds'));
    const { result } = renderHook(() => useSignInForm());
    await act(() => result.current.submit());
    await waitFor(() => expect(result.current.error).toBe('bad creds'));
    expect(navigate).not.toHaveBeenCalled();
  });
});
