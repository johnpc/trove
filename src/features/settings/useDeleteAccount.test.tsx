import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const data = vi.hoisted(() => ({ deleteAccount: vi.fn() }));
vi.mock('../../lib/dataClient', () => ({
  dataClient: { mutations: data },
  unwrap: (r: { data: boolean | null; errors?: { message: string }[] }) => {
    if (r.errors?.length) throw new Error(r.errors.map((e) => e.message).join('; '));
    return r.data;
  },
}));
const auth = vi.hoisted(() => ({ deleteAccount: vi.fn() }));
vi.mock('../auth/useAuth', () => ({ useAuth: () => auth }));
const toast = vi.hoisted(() => ({ showToast: vi.fn() }));
vi.mock('../shell/toastBus', () => toast);

import { useDeleteAccount } from './useDeleteAccount';

describe('useDeleteAccount', () => {
  beforeEach(() => vi.clearAllMocks());

  it('purges on the server, then deletes the sign-in, and says so', async () => {
    data.deleteAccount.mockResolvedValue({ data: true });
    const { result } = renderHook(() => useDeleteAccount());
    act(() => result.current.ask());
    expect(result.current.state.status).toBe('confirming');
    await act(() => result.current.confirm());
    expect(data.deleteAccount).toHaveBeenCalled();
    expect(auth.deleteAccount).toHaveBeenCalled();
    expect(toast.showToast).toHaveBeenCalledWith('Your account is deleted.');
    expect(result.current.state.status).toBe('idle');
  });

  it('keeps the sign-in when the purge fails, and shows why', async () => {
    data.deleteAccount.mockResolvedValue({ data: null, errors: [{ message: 'Mailbox busy' }] });
    const { result } = renderHook(() => useDeleteAccount());
    act(() => result.current.ask());
    await act(() => result.current.confirm());
    expect(auth.deleteAccount).not.toHaveBeenCalled();
    expect(result.current.state).toEqual({ status: 'failed', error: 'Mailbox busy' });
    act(() => result.current.ask());
    expect(result.current.state.status).toBe('confirming');
    act(() => result.current.cancel());
    expect(result.current.state.status).toBe('idle');
  });

  it('confirm does nothing unless the question is open; a bare throw gets the fallback', async () => {
    const { result } = renderHook(() => useDeleteAccount());
    await act(() => result.current.confirm());
    expect(data.deleteAccount).not.toHaveBeenCalled();
    data.deleteAccount.mockRejectedValue('boom');
    act(() => result.current.ask());
    await act(() => result.current.confirm());
    expect(result.current.state).toEqual({
      status: 'failed',
      error: 'Could not delete the account. Try again.',
    });
  });
});
