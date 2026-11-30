import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const m = vi.hoisted(() => ({ start: vi.fn(), connect: vi.fn(), add: vi.fn(), toast: vi.fn() }));
vi.mock('./gmailConnect', () => ({ startGmailConnect: m.start }));
vi.mock('./connectApi', () => ({ connectGmail: m.connect, useAddMailbox: () => m.add }));
vi.mock('../shell/toastBus', () => ({ showToast: m.toast }));

import { useGmailConnect } from './useGmailConnect';

describe('useGmailConnect', () => {
  beforeEach(() => {
    m.start.mockReset();
    m.connect.mockReset();
    m.add.mockReset();
    m.toast.mockReset();
  });
  it('on the web just starts the redirect (no code comes back here)', async () => {
    m.start.mockResolvedValue(null);
    const { result } = renderHook(() => useGmailConnect());
    await act(() => result.current.start());
    expect(m.connect).not.toHaveBeenCalled();
    expect(result.current.busy).toBe(false);
  });
  it('in the shell exchanges the native code, caches the mailbox and toasts', async () => {
    m.start.mockResolvedValue('code1');
    m.connect.mockResolvedValue({ id: 'g', address: 'me@gmail.com' });
    const { result } = renderHook(() => useGmailConnect());
    await act(() => result.current.start());
    expect(m.connect).toHaveBeenCalledWith('code1', '');
    expect(m.add).toHaveBeenCalledWith(expect.objectContaining({ id: 'g' }));
    expect(m.toast).toHaveBeenCalledWith('Connected me@gmail.com. Pulling your inbox…');
  });
  it('records a failure on the machine and clears busy', async () => {
    m.start.mockRejectedValue(new Error('cancelled'));
    const { result } = renderHook(() => useGmailConnect());
    await act(() => result.current.start());
    expect(result.current.error).toBe('cancelled');
    expect(result.current.busy).toBe(false);
  });
});
