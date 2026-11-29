import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const signIn = vi.hoisted(() => vi.fn());
vi.mock('./useAuth', () => ({ useAuth: () => ({ signIn }) }));

import { useSignInForm } from './useSignInForm';

describe('useSignInForm', () => {
  beforeEach(() => vi.clearAllMocks());

  it('signs in with the typed credentials', async () => {
    signIn.mockResolvedValue(undefined);
    const { result } = renderHook(() => useSignInForm());
    act(() => {
      result.current.setEmail('a@b.com');
      result.current.setPassword('pw');
    });
    await act(() => result.current.submit());
    expect(signIn).toHaveBeenCalledWith('a@b.com', 'pw');
  });

  it('surfaces the failure and stays put', async () => {
    signIn.mockRejectedValue(new Error('bad creds'));
    const { result } = renderHook(() => useSignInForm());
    await act(() => result.current.submit());
    await waitFor(() => expect(result.current.error).toBe('bad creds'));
  });
});
