import { describe, it, expect, vi } from 'vitest';

const native = vi.hoisted(() => ({
  isNativeShell: vi.fn(() => false),
  nativeGmailAuthCode: vi.fn(async () => 'srv-code'),
}));
vi.mock('../auth/nativeSocial', () => native);
import {
  consumeGmailCallback,
  gmailCallbackUrl,
  gmailConnectUrl,
  startGmailConnect,
} from './gmailConnect';

const store = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  } as Storage;
};

describe('gmail connect', () => {
  it('asks Google for an offline code with the Gmail modify scope, back to our callback', () => {
    const u = new URL(gmailConnectUrl('https://trove.jpc.io', 'st'));
    expect(u.searchParams.get('response_type')).toBe('code');
    expect(u.searchParams.get('access_type')).toBe('offline');
    expect(u.searchParams.get('prompt')).toBe('consent');
    expect(u.searchParams.get('scope')).toContain('gmail.modify');
    expect(u.searchParams.get('redirect_uri')).toBe(gmailCallbackUrl('https://trove.jpc.io'));
  });
  it('accepts the code only with the state it issued, once', () => {
    const s = store();
    s.setItem('trove.gmail.state', 'abc');
    expect(consumeGmailCallback('?state=abc&code=c1', s)).toBe('c1');
    expect(consumeGmailCallback('?state=abc&code=c1', s)).toBeNull();
    s.setItem('trove.gmail.state', 'abc');
    expect(consumeGmailCallback('?state=zzz&code=c1', s)).toBeNull();
    s.setItem('trove.gmail.state', 'abc');
    expect(consumeGmailCallback('?state=abc&error=access_denied', s)).toBeNull();
  });
  it('startGmailConnect on the web stores the state and leaves for Google', async () => {
    const assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, origin: 'https://trove.jpc.io', assign });
    expect(await startGmailConnect()).toBeNull();
    expect(sessionStorage.getItem('trove.gmail.state')).toBeTruthy();
    expect(assign.mock.calls[0][0]).toContain('accounts.google.com');
    vi.unstubAllGlobals();
  });
  it('startGmailConnect in the shell returns the native server auth code', async () => {
    native.isNativeShell.mockReturnValue(true);
    expect(await startGmailConnect()).toBe('srv-code');
    expect(native.nativeGmailAuthCode).toHaveBeenCalledWith([
      'https://www.googleapis.com/auth/gmail.modify',
      'https://www.googleapis.com/auth/gmail.send',
      'email',
    ]);
    native.isNativeShell.mockReturnValue(false);
  });
});
