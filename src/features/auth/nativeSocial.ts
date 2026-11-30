import { Capacitor } from '@capacitor/core';
import { SocialLogin } from '@capgo/capacitor-social-login';
import type { SocialProvider } from '../../lib/providers';
import { GOOGLE_IOS_CLIENT_ID, GOOGLE_WEB_CLIENT_ID } from '../../lib/socialConfig';
import { emailFromIdToken } from './idToken';

import type { SocialIdentity } from './socialIdentity';

/** True inside the iOS/Android shells, where the OS sign-in sheets exist. */
export const isNativeShell = (): boolean => Capacitor.isNativePlatform();

type GoogleMode = 'online' | 'offline';
let initialized: { mode: GoogleMode; done: Promise<void> } | null = null;
/** The plugin is configured once per Google mode: `online` yields identity
 * tokens for sign-in, `offline` yields a server auth code for Gmail access. */
const init = (mode: GoogleMode = 'online') => {
  if (initialized?.mode !== mode) {
    const attempt = {
      mode,
      done: SocialLogin.initialize({
        apple: {},
        google: {
          iOSClientId: GOOGLE_IOS_CLIENT_ID,
          webClientId: GOOGLE_WEB_CLIENT_ID,
          iOSServerClientId: GOOGLE_WEB_CLIENT_ID,
          mode,
        },
      }),
    };
    // A rejected promise cached forever would fail every later attempt with the
    // first failure; forget it so the next sign-in configures the plugin again.
    attempt.done = attempt.done.catch((e: Error) => {
      if (initialized === attempt) initialized = null;
      throw e;
    });
    initialized = attempt;
  }
  return initialized.done;
};

/** The Gmail consent inside the shell: Google's native sheet, offline mode, so
 * the backend can trade the returned server auth code for a refresh token. */
export async function nativeGmailAuthCode(scopes: string[]): Promise<string> {
  await init('offline');
  const res = await SocialLogin.login({
    provider: 'google',
    options: { scopes, forceRefreshToken: true },
  });
  const result = res.result as { serverAuthCode?: string | null };
  if (!result.serverAuthCode) throw new Error('Google did not return an authorization code.');
  return result.serverAuthCode;
}

/** Shows the OS sheet for the provider and returns the identity it vouches for. */
export async function nativeIdentity(provider: SocialProvider): Promise<SocialIdentity> {
  await init();
  const kind = provider === 'Apple' ? 'apple' : 'google';
  const res =
    kind === 'apple'
      ? await SocialLogin.login({ provider: 'apple', options: { scopes: ['email', 'name'] } })
      : await SocialLogin.login({ provider: 'google', options: { scopes: ['email', 'profile'] } });
  const result = res.result as { idToken?: string | null };
  const token = result.idToken ?? null;
  const email = token ? emailFromIdToken(token) : null;
  if (!token || !email) throw new Error(`${provider} did not return a usable identity token.`);
  return { provider: kind, token, email };
}
