import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const native = vi.hoisted(() => ({
  permission: vi.fn(),
  ask: vi.fn(),
  token: vi.fn(),
  save: vi.fn(),
  forget: vi.fn(),
}));
vi.mock('./pushClient', () => ({
  permissionState: native.permission,
  askPermission: native.ask,
  deviceToken: native.token,
}));
vi.mock('./deviceApi', () => ({ saveDevice: native.save, forgetDevice: native.forget }));

describe('notifyStore', () => {
  beforeEach(async () => {
    vi.resetModules();
    localStorage.clear();
    for (const f of Object.values(native)) f.mockReset();
    native.token.mockResolvedValue('tok-1');
    native.save.mockResolvedValue(undefined);
    native.forget.mockResolvedValue(undefined);
  });

  it('at launch, registers only if permission was already granted', async () => {
    const s = await import('./notifyStore');
    native.permission.mockResolvedValue('prompt');
    await s.startNotifications();
    expect(native.token).not.toHaveBeenCalled();
    native.permission.mockResolvedValue('granted');
    await s.startNotifications();
    expect(native.save).toHaveBeenCalledWith('tok-1', { notify: 'KEEPS', badge: 'KEEPS' });
  });

  it('turning on asks iOS once; a yes registers, a no does not', async () => {
    const s = await import('./notifyStore');
    native.ask.mockResolvedValue('denied');
    expect(await s.turnOnNotifications()).toBe('denied');
    expect(native.save).not.toHaveBeenCalled();
    native.ask.mockResolvedValue('granted');
    expect(await s.turnOnNotifications()).toBe('granted');
    expect(native.save).toHaveBeenCalledTimes(1);
  });

  it('a new choice is remembered and sent with the token, and shared with every reader', async () => {
    const s = await import('./notifyStore');
    native.permission.mockResolvedValue('granted');
    await s.startNotifications();
    const { result } = renderHook(() => s.useNotify());
    await act(() => s.choosePrefs({ notify: 'ALL', badge: 'OFF' }));
    expect(result.current.prefs).toEqual({ notify: 'ALL', badge: 'OFF' });
    expect(JSON.parse(localStorage.getItem('trove.notify') ?? '{}')).toEqual({
      notify: 'ALL',
      badge: 'OFF',
    });
    expect(native.save).toHaveBeenLastCalledWith('tok-1', { notify: 'ALL', badge: 'OFF' });
  });

  it('a choice before any token is kept for when one comes', async () => {
    const s = await import('./notifyStore');
    await s.choosePrefs({ notify: 'OFF', badge: 'ALL' });
    expect(native.save).not.toHaveBeenCalled();
  });

  it('signing out forgets this phone, and never fails the sign-out', async () => {
    const s = await import('./notifyStore');
    await s.stopNotifications();
    expect(native.forget).not.toHaveBeenCalled(); // no token, nothing to forget
    native.permission.mockResolvedValue('granted');
    await s.startNotifications();
    native.forget.mockRejectedValue(new Error('offline'));
    await expect(s.stopNotifications()).resolves.toBeUndefined();
    expect(native.forget).toHaveBeenCalledWith('tok-1');
  });
});
