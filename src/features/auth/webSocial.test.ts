import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  callbackUrl,
  consumeGoogleCallback,
  googleRedirectUrl,
  startGoogleRedirect,
  webIdentity,
} from './webSocial';
import { webAppleIdentity } from './webApple';

const jwt = (email: string) => `h.${btoa(JSON.stringify({ email }))}.s`;
const store = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  } as Storage;
};

describe('google redirect', () => {
  it('builds the implicit id_token request to our own callback', () => {
    const u = new URL(googleRedirectUrl('https://trove.jpc.io', 'st'));
    expect(u.origin + u.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(u.searchParams.get('redirect_uri')).toBe('https://trove.jpc.io/auth/callback');
    expect(u.searchParams.get('response_type')).toBe('id_token');
    expect(u.searchParams.get('state')).toBe('st');
    expect(callbackUrl('http://localhost:5173')).toBe('http://localhost:5173/auth/callback');
  });
  it('accepts the callback only with a token and the state it issued, once', () => {
    const s = store();
    s.setItem('trove.social.state', 'abc');
    expect(consumeGoogleCallback(`#state=abc&id_token=${jwt('Me@x.io')}`, s)).toEqual({
      provider: 'google',
      token: jwt('Me@x.io'),
      email: 'me@x.io',
    });
    expect(consumeGoogleCallback(`#state=abc&id_token=${jwt('me@x.io')}`, s)).toBeNull(); // state consumed
    s.setItem('trove.social.state', 'abc');
    expect(consumeGoogleCallback(`#state=other&id_token=${jwt('me@x.io')}`, s)).toBeNull();
    s.setItem('trove.social.state', 'abc');
    expect(consumeGoogleCallback('#state=abc', s)).toBeNull();
  });
  it('startGoogleRedirect stores the state and leaves for Google', () => {
    const assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, origin: 'https://trove.jpc.io', assign });
    startGoogleRedirect();
    expect(sessionStorage.getItem('trove.social.state')).toBeTruthy();
    expect(assign.mock.calls[0][0]).toContain('accounts.google.com');
    vi.unstubAllGlobals();
  });
});

describe('apple popup', () => {
  beforeEach(() => {
    delete window.AppleID;
  });
  it('initialises the SDK for our Services ID and returns the identity from the popup', async () => {
    const init = vi.fn();
    const signIn = vi.fn(async () => ({ authorization: { id_token: jwt('A@x.io') } }));
    window.AppleID = { auth: { init, signIn } };
    const id = await webAppleIdentity();
    expect(id).toEqual({ provider: 'apple', token: jwt('A@x.io'), email: 'a@x.io' });
    expect(init).toHaveBeenCalledWith(
      expect.objectContaining({
        clientId: 'com.johncorser.trove.signin',
        usePopup: true,
        scope: 'name email',
      }),
    );
    expect(await webIdentity('Apple')).toEqual(id);
  });
  it('fails loudly when Apple returns no email', async () => {
    window.AppleID = {
      auth: {
        init: vi.fn(),
        signIn: vi.fn(async () => ({ authorization: { id_token: 'h.e30.s' } })),
      },
    };
    await expect(webAppleIdentity()).rejects.toThrow('usable identity token');
  });
  it('loads the SDK script when absent and reports a load failure', async () => {
    const append = vi.spyOn(document.head, 'appendChild').mockImplementation((node) => {
      (node as HTMLScriptElement).onerror?.(new Event('error'));
      return node;
    });
    await expect(webAppleIdentity()).rejects.toThrow('Could not load');
    append.mockRestore();
  });
});
