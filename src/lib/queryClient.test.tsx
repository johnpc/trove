import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClientProvider, useMutation } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { describe, it, expect, vi } from 'vitest';

const showToast = vi.hoisted(() => vi.fn());
vi.mock('../features/shell/toastBus', () => ({ showToast }));

import { queryClient } from './queryClient';

describe('queryClient', () => {
  it('surfaces a toast whenever any mutation fails', async () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(
      () => useMutation({ mutationFn: () => Promise.reject(new Error('boom')), retry: false }),
      { wrapper },
    );
    act(() => result.current.mutate());
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(showToast).toHaveBeenCalledWith(expect.stringMatching(/went wrong/));
  });
});
