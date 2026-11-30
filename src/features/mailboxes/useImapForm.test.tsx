import { act, renderHook } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const m = vi.hoisted(() => ({ mutateAsync: vi.fn(), navigate: vi.fn(), toast: vi.fn() }));
vi.mock('./connectApi', () => ({ useConnectImap: () => ({ mutateAsync: m.mutateAsync }) }));
vi.mock('react-router-dom', () => ({ useNavigate: () => m.navigate }));
vi.mock('../shell/toastBus', () => ({ showToast: m.toast }));

import { useImapForm } from './useImapForm';

describe('useImapForm', () => {
  beforeEach(() => {
    m.mutateAsync.mockReset();
    m.navigate.mockReset();
    m.toast.mockReset();
  });
  it('starts on the iCloud preset, validates, and connects then returns to settings', async () => {
    m.mutateAsync.mockResolvedValue({ address: 'me@icloud.com' });
    const { result } = renderHook(() => useImapForm());
    expect(result.current.form.host).toBe('imap.mail.me.com');
    expect(result.current.valid).toBe(false);
    act(() => {
      result.current.set('username', ' me@icloud.com ');
      result.current.set('password', 'abcd-efgh');
    });
    expect(result.current.valid).toBe(true);
    await act(() => result.current.submit());
    expect(m.mutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        host: 'imap.mail.me.com',
        port: 993,
        username: 'me@icloud.com',
        displayName: 'iCloud',
      }),
    );
    expect(m.toast).toHaveBeenCalledWith('Connected me@icloud.com. Pulling your inbox…');
    expect(m.navigate).toHaveBeenCalledWith('/settings', { replace: true });
  });
  it('presets swap host/port/name; "other" keeps the typed name; failures become the form error', async () => {
    m.mutateAsync.mockRejectedValue(new Error('Invalid credentials'));
    const { result } = renderHook(() => useImapForm());
    act(() => result.current.setPreset('fastmail'));
    expect(result.current.form).toMatchObject({
      host: 'imap.fastmail.com',
      displayName: 'Fastmail',
    });
    act(() => {
      result.current.set('displayName', 'Work');
      result.current.setPreset('other');
    });
    expect(result.current.form).toMatchObject({ host: '', displayName: 'Work' });
    act(() => {
      result.current.set('host', 'mail.example.com');
      result.current.set('username', 'a@b.c');
      result.current.set('password', 'x');
    });
    await act(() => result.current.submit());
    expect(result.current.error).toBe('Invalid credentials');
  });
});
