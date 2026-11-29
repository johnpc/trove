import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

const signOut = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ email: 'a@b.com', signOut }) }));
vi.mock('./mailboxApi', () => ({ useMailboxes: () => ({ data: [], isLoading: false }) }));

import { useSettings } from './useSettings';

describe('useSettings', () => {
  it('exposes the email, the mailboxes query, and sign-out', async () => {
    const { result } = renderHook(() => useSettings());
    expect(result.current.email).toBe('a@b.com');
    expect(result.current.mailboxes.data).toEqual([]);
    await act(() => result.current.signOut());
    expect(signOut).toHaveBeenCalled();
  });
});
