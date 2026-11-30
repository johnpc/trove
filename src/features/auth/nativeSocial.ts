import { Capacitor } from '@capacitor/core';
import { SocialLogin } from '@capgo/capacitor-social-login';
import type { SocialProvider } from '../../lib/providers';
import { GOOGLE_IOS_CLIENT_ID, GOOGLE_WEB_CLIENT_ID } from '../../lib/socialConfig';
import { emailFromIdToken } from './idToken';

/** What the native sheet hands back: which provider, its identity token, and
 * the email that token asserts. */
export interface NativeIdentity {
  provider: 'apple' | 'google';
  token: string;
  email: string;
}

/** True inside the iOS/Android shells, where the OS sign-in sheets exist. */
export const isNativeShell = (): boolean => Capacitor.isNativePlatform();

let initialized: Promise<void> | null = null;
const init = () =>
  (initialized ??= SocialLogin.initialize({
    apple: {},
    google: {
      iOSClientId: GOOGLE_IOS_CLIENT_ID,
      webClientId: GOOGLE_WEB_CLIENT_ID,
      mode: 'online',
    },
  }));

/** Shows the OS sheet for the provider and returns the identity it vouches for. */
export async function nativeIdentity(provider: SocialProvider): Promise<NativeIdentity> {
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
