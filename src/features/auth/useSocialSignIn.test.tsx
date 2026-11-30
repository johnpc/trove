import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

const signInWithProvider = vi.hoisted(() => vi.fn());
vi.mock('./useAuth', () => ({ useAuth: () => ({ signInWithProvider }) }));
vi.mock('../../lib/amplify', () => ({ providers: ['Google'] }));

import { useSocialSignIn } from './useSocialSignIn';

describe('useSocialSignIn', () => {
  it('exposes the configured providers and runs the redirect through the form machine', async () => {
    signInWithProvider.mockResolvedValue(undefined);
    const { result } = renderHook(() => useSocialSignIn());
    expect(result.current.providers).toEqual(['Google']);
    await act(() => result.current.pick('Google'));
    expect(signInWithProvider).toHaveBeenCalledWith('Google');
    expect(result.current.error).toBeNull();
  });

  it('surfaces a failed redirect start as the form error', async () => {
    signInWithProvider.mockRejectedValue(new Error('oauth param not configured'));
    const { result } = renderHook(() => useSocialSignIn());
    await act(() => result.current.pick('Google'));
    expect(result.current.error).toBe('oauth param not configured');
  });
});
