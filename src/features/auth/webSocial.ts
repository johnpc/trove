import type { SocialProvider } from '../../lib/providers';
import { GOOGLE_WEB_CLIENT_ID } from '../../lib/socialConfig';
import { webAppleIdentity } from './webApple';
import { emailFromIdToken } from './idToken';
import type { SocialIdentity } from './socialIdentity';

/** Where providers send the browser back; registered in both consoles. */
export const callbackUrl = (origin: string) => `${origin}/auth/callback`;
const STATE_KEY = 'trove.social.state';

/** Google on the web: the browser leaves for Google and returns to
 * /auth/callback with the identity token in the URL fragment. */
export function googleRedirectUrl(origin: string, state: string): string {
  const q = new URLSearchParams({
    client_id: GOOGLE_WEB_CLIENT_ID,
    redirect_uri: callbackUrl(origin),
    response_type: 'id_token',
    scope: 'openid email profile',
    nonce: state,
    state,
    prompt: 'select_account',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

export function startGoogleRedirect(): void {
  const state = crypto.getRandomValues(new Uint32Array(4)).join('-');
  sessionStorage.setItem(STATE_KEY, state);
  window.location.assign(googleRedirectUrl(window.location.origin, state));
}

/** Reads the identity out of the callback URL fragment; null when it is not
 * ours (missing token, or a state we did not issue). Clears the state. */
export function consumeGoogleCallback(
  hash: string,
  storage: Storage = sessionStorage,
): SocialIdentity | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const token = params.get('id_token');
  const expected = storage.getItem(STATE_KEY);
  storage.removeItem(STATE_KEY);
  if (!token || !expected || params.get('state') !== expected) return null;
  const email = emailFromIdToken(token);
  return email ? { provider: 'google', token, email } : null;
}

/** Entry point for the web buttons. Google resolves only after the redirect
 * round-trip, in AuthCallback. */
export async function webIdentity(provider: SocialProvider): Promise<SocialIdentity | null> {
  if (provider === 'Apple') return webAppleIdentity();
  startGoogleRedirect();
  return null;
}
