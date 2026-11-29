import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const auth = vi.hoisted(() => ({ signUp: vi.fn(), confirmSignUp: vi.fn(), signIn: vi.fn() }));
const navigate = vi.hoisted(() => vi.fn());
vi.mock('./useAuth', () => ({ useAuth: () => auth }));
vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));

import { useSignUpForm } from './useSignUpForm';

describe('useSignUpForm', () => {
  beforeEach(() => vi.clearAllMocks());

  it('moves to the confirm phase, then confirms + signs in', async () => {
    auth.signUp.mockResolvedValue({ needsConfirmation: true });
    const { result } = renderHook(() => useSignUpForm());
    act(() => {
      result.current.setEmail('a@b.com');
      result.current.setPassword('pw');
    });
    await act(() => result.current.submitDetails());
    expect(result.current.phase).toBe('confirm');
    act(() => result.current.setCode('123456'));
    await act(() => result.current.submitCode());
    expect(auth.confirmSignUp).toHaveBeenCalledWith('a@b.com', '123456');
    expect(auth.signIn).toHaveBeenCalledWith('a@b.com', 'pw');
    expect(navigate).toHaveBeenCalledWith('/inbox', { replace: true });
  });

  it('skips confirmation when Cognito does not require it', async () => {
    auth.signUp.mockResolvedValue({ needsConfirmation: false });
    const { result } = renderHook(() => useSignUpForm());
    await act(() => result.current.submitDetails());
    expect(result.current.phase).toBe('collect');
    expect(auth.signIn).toHaveBeenCalled();
  });

  it('reports errors from either step', async () => {
    auth.signUp.mockRejectedValue(new Error('taken'));
    const { result } = renderHook(() => useSignUpForm());
    await act(() => result.current.submitDetails());
    expect(result.current.error).toBe('taken');
  });
});
