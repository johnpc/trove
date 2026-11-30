import { describe, it, expect, vi, beforeEach } from 'vitest';

const cap = vi.hoisted(() => ({ isNativePlatform: vi.fn(() => false) }));
const plugin = vi.hoisted(() => ({ initialize: vi.fn(async () => {}), login: vi.fn() }));
vi.mock('@capacitor/core', () => ({ Capacitor: cap }));
vi.mock('@capgo/capacitor-social-login', () => ({ SocialLogin: plugin }));

import { isNativeShell, nativeGmailAuthCode, nativeIdentity } from './nativeSocial';

const jwt = (email: string) => `h.${btoa(JSON.stringify({ email }))}.s`;

describe('nativeSocial', () => {
  beforeEach(() => plugin.login.mockReset());
  it('reports the shell from Capacitor', () => {
    expect(isNativeShell()).toBe(false);
    cap.isNativePlatform.mockReturnValue(true);
    expect(isNativeShell()).toBe(true);
  });
  it('initializes once and returns provider, token and email from the sheet', async () => {
    plugin.login.mockResolvedValue({ provider: 'apple', result: { idToken: jwt('Me@x.io') } });
    const a = await nativeIdentity('Apple');
    expect(a).toEqual({ provider: 'apple', token: jwt('Me@x.io'), email: 'me@x.io' });
    plugin.login.mockResolvedValue({
      provider: 'google',
      result: { idToken: jwt('g@x.io'), responseType: 'online' },
    });
    const g = await nativeIdentity('Google');
    expect(g.provider).toBe('google');
    expect(plugin.initialize).toHaveBeenCalledTimes(1);
    expect(plugin.login).toHaveBeenLastCalledWith({
      provider: 'google',
      options: { scopes: ['email', 'profile'] },
    });
  });
  it('fails loudly when the sheet returns no usable token', async () => {
    plugin.login.mockResolvedValue({ provider: 'apple', result: { idToken: null } });
    await expect(nativeIdentity('Apple')).rejects.toThrow('usable identity token');
  });

  it('switches the plugin to offline mode for Gmail consent and returns the server auth code', async () => {
    plugin.initialize.mockClear();
    plugin.login.mockResolvedValue({
      provider: 'google',
      result: { responseType: 'offline', serverAuthCode: 'srv' },
    });
    expect(await nativeGmailAuthCode(['scope1'])).toBe('srv');
    expect(plugin.initialize).toHaveBeenCalledWith(
      expect.objectContaining({ google: expect.objectContaining({ mode: 'offline' }) }),
    );
    expect(plugin.login).toHaveBeenLastCalledWith({
      provider: 'google',
      options: { scopes: ['scope1'], forceRefreshToken: true },
    });
    plugin.login.mockResolvedValue({ provider: 'google', result: { responseType: 'offline' } });
    await expect(nativeGmailAuthCode(['scope1'])).rejects.toThrow('authorization code');
    // Back to online for a plain sign-in: re-initialised once more.
    plugin.initialize.mockClear();
    plugin.login.mockResolvedValue({
      provider: 'google',
      result: { idToken: jwt('g@x.io'), responseType: 'online' },
    });
    await nativeIdentity('Google');
    expect(plugin.initialize).toHaveBeenCalledWith(
      expect.objectContaining({ google: expect.objectContaining({ mode: 'online' }) }),
    );
  });
});
