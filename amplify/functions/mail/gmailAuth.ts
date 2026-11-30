import { json, type TokenResponse } from './gmailTypes';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';

export interface GoogleApp {
  clientId: string;
  clientSecret: string;
}

/** Trades the one-time OAuth code for tokens (needs the client secret). */
export async function exchangeCode(
  app: GoogleApp,
  code: string,
  redirectUri: string,
): Promise<TokenResponse> {
  const body = new URLSearchParams({
    code,
    client_id: app.clientId,
    client_secret: app.clientSecret,
    grant_type: 'authorization_code',
  });
  // A server auth code from the native Google sheet carries no redirect URI.
  if (redirectUri) body.set('redirect_uri', redirectUri);
  return json<TokenResponse>(await fetch(TOKEN_URL, { method: 'POST', body }));
}

export async function refreshAccessToken(app: GoogleApp, refreshToken: string): Promise<string> {
  const body = new URLSearchParams({
    refresh_token: refreshToken,
    client_id: app.clientId,
    client_secret: app.clientSecret,
    grant_type: 'refresh_token',
  });
  return (await json<TokenResponse>(await fetch(TOKEN_URL, { method: 'POST', body }))).access_token;
}
