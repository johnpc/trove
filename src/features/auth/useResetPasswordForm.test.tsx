import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const auth = vi.hoisted(() => ({
  resetPassword: vi.fn(),
  confirmResetPassword: vi.fn(),
  signIn: vi.fn(),
}));
const navigate = vi.hoisted(() => vi.fn());
vi.mock('./useAuth', () => ({ useAuth: () => auth }));
vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));

import { useResetPasswordForm } from './useResetPasswordForm';

describe('useResetPasswordForm', () => {
  beforeEach(() => vi.clearAllMocks());

  it('requests a code, then sets the password and signs in', async () => {
    const { result } = renderHook(() => useResetPasswordForm());
    act(() => result.current.setEmail('a@b.com'));
    await act(() => result.current.submitEmail());
    expect(auth.resetPassword).toHaveBeenCalledWith('a@b.com');
    expect(result.current.phase).toBe('confirm');
    act(() => {
      result.current.setCode('42');
      result.current.setPassword('newpw');
    });
    await act(() => result.current.submitNewPassword());
    expect(auth.confirmResetPassword).toHaveBeenCalledWith('a@b.com', '42', 'newpw');
    expect(auth.signIn).toHaveBeenCalledWith('a@b.com', 'newpw');
    expect(navigate).toHaveBeenCalledWith('/inbox', { replace: true });
  });

  it('surfaces a failed request', async () => {
    auth.resetPassword.mockRejectedValue(new Error('no such user'));
    const { result } = renderHook(() => useResetPasswordForm());
    await act(() => result.current.submitEmail());
    expect(result.current.error).toBe('no such user');
    expect(result.current.phase).toBe('request');
  });
});
