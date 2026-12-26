/** A Cognito access token for the Trove account, refreshed as it expires.
 * Three ways in, tried in order: TROVE_REFRESH_TOKEN (what the web app keeps
 * in localStorage — lasts 10 years, works for Apple / Google sign-ins too),
 * TROVE_USERNAME + TROVE_PASSWORD (an email sign-in), or a macOS Keychain
 * item (TROVE_KEYCHAIN_ACCOUNT, service trove.jpc.io.refreshToken — the same
 * item the trove CLI keeps). */
import type { TroveEndpoints } from './config';
import { keychainRead } from './keychain';

export interface Credentials {
  refreshToken?: string;
  username?: string;
  password?: string;
}

export function credentialsFrom(env: NodeJS.ProcessEnv): Credentials {
  if (env.TROVE_REFRESH_TOKEN) return { refreshToken: env.TROVE_REFRESH_TOKEN };
  if (env.TROVE_USERNAME && env.TROVE_PASSWORD)
    return { username: env.TROVE_USERNAME, password: env.TROVE_PASSWORD };
  const account = env.TROVE_KEYCHAIN_ACCOUNT;
  if (account) {
    const token = keychainRead(account, 'trove.jpc.io.refreshToken');
    if (token) return { refreshToken: token };
  }
  throw new Error(
    'No Trove credentials: set TROVE_REFRESH_TOKEN, or TROVE_USERNAME and TROVE_PASSWORD, or TROVE_KEYCHAIN_ACCOUNT.',
  );
}

/** Seconds until a JWT expires (0 for anything unreadable). */
export function secondsLeft(jwt: string, now = Date.now()): number {
  try {
    const payload = JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString('utf8'));
    return Math.floor(Number(payload.exp) - now / 1000);
  } catch {
    return 0;
  }
}

interface AuthResult {
  AuthenticationResult?: { AccessToken?: string; RefreshToken?: string };
  message?: string;
}

async function initiateAuth(
  ep: TroveEndpoints,
  body: Record<string, string | Record<string, string>>,
  fetchImpl: typeof fetch,
): Promise<string> {
  const res = await fetchImpl(ep.cognitoUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-amz-json-1.1',
      'X-Amz-Target': 'AWSCognitoIdentityProviderService.InitiateAuth',
    },
    body: JSON.stringify({ ClientId: ep.clientId, ...body }),
  });
  const data = (await res.json()) as AuthResult;
  const token = data.AuthenticationResult?.AccessToken;
  if (!res.ok || !token) throw new Error(`Trove sign-in failed: ${data.message ?? res.status}`);
  return token;
}

/** `token()` hands back a live access token, signing in again a couple of
 * minutes before the current one runs out. */
export function tokenSource(
  ep: TroveEndpoints,
  creds: Credentials,
  fetchImpl: typeof fetch = fetch,
): () => Promise<string> {
  let current: string | null = null;
  return async () => {
    if (current && secondsLeft(current) > 120) return current;
    current = creds.refreshToken
      ? await initiateAuth(
          ep,
          { AuthFlow: 'REFRESH_TOKEN_AUTH', AuthParameters: { REFRESH_TOKEN: creds.refreshToken } },
          fetchImpl,
        )
      : await initiateAuth(
          ep,
          {
            AuthFlow: 'USER_PASSWORD_AUTH',
            AuthParameters: { USERNAME: creds.username ?? '', PASSWORD: creds.password ?? '' },
          },
          fetchImpl,
        );
    return current;
  };
}
