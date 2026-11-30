import { GOOGLE_WEB_CLIENT_ID } from '../../lib/socialConfig';

const STATE_KEY = 'trove.gmail.state';
const GMAIL_SCOPE = 'openid email https://www.googleapis.com/auth/gmail.modify';

export const gmailCallbackUrl = (origin: string) => `${origin}/auth/gmail/callback`;

/** Authorization-code request for offline Gmail access; the code comes back to
 * our callback and the backend trades it for a refresh token. */
export function gmailConnectUrl(origin: string, state: string): string {
  const q = new URLSearchParams({
    client_id: GOOGLE_WEB_CLIENT_ID,
    redirect_uri: gmailCallbackUrl(origin),
    response_type: 'code',
    scope: GMAIL_SCOPE,
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

export function startGmailConnect(): void {
  const state = crypto.getRandomValues(new Uint32Array(4)).join('-');
  sessionStorage.setItem(STATE_KEY, state);
  window.location.assign(gmailConnectUrl(window.location.origin, state));
}

/** The code from the callback query string, only with the state we issued. */
export function consumeGmailCallback(
  search: string,
  storage: Storage = sessionStorage,
): string | null {
  const params = new URLSearchParams(search.replace(/^\?/, ''));
  const expected = storage.getItem(STATE_KEY);
  storage.removeItem(STATE_KEY);
  const code = params.get('code');
  if (!code || !expected || params.get('state') !== expected) return null;
  return code;
}
