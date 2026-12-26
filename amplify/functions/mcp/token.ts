/** POST /token: a code (with its PKCE verifier) or a refresh token becomes an
 * access token. Tokens rotate: a refresh token is good once. */
import { byCode, byRefresh, patchGrant, type Grant, type GrantClient } from './grants';
import {
  ACCESS_TTL_MS,
  expired,
  expiresAt,
  pkceMatches,
  randomToken,
  REFRESH_TTL_MS,
  sha256,
} from './tokens';

export interface TokenReply {
  status: number;
  body: Record<string, string | number>;
}
const oauthError = (error: string, description: string, status = 400): TokenReply => ({
  status,
  body: { error, error_description: description },
});

async function issue(client: GrantClient, grant: Grant): Promise<TokenReply> {
  const access = randomToken();
  const refresh = randomToken();
  await patchGrant(client, grant.id, {
    codeHash: null,
    codeChallenge: null,
    codeExpiresAt: null,
    accessHash: sha256(access),
    accessExpiresAt: expiresAt(ACCESS_TTL_MS),
    refreshHash: sha256(refresh),
    refreshExpiresAt: expiresAt(REFRESH_TTL_MS),
    lastUsedAt: new Date().toISOString(),
  });
  return {
    status: 200,
    body: {
      access_token: access,
      token_type: 'Bearer',
      expires_in: Math.floor(ACCESS_TTL_MS / 1000),
      refresh_token: refresh,
    },
  };
}

export async function tokenEndpoint(
  client: GrantClient,
  form: Record<string, string>,
): Promise<TokenReply> {
  if (form.grant_type === 'authorization_code') {
    const grant = form.code ? await byCode(client, sha256(form.code)) : null;
    if (!grant || expired(grant.codeExpiresAt))
      return oauthError('invalid_grant', 'The code is unknown or has expired.');
    if (grant.redirectUri && form.redirect_uri && form.redirect_uri !== grant.redirectUri)
      return oauthError('invalid_grant', 'The redirect address does not match.');
    if (!pkceMatches(form.code_verifier ?? '', grant.codeChallenge ?? ''))
      return oauthError('invalid_grant', 'The PKCE verifier does not match.');
    return issue(client, grant);
  }
  if (form.grant_type === 'refresh_token') {
    const grant = form.refresh_token ? await byRefresh(client, sha256(form.refresh_token)) : null;
    if (!grant || expired(grant.refreshExpiresAt))
      return oauthError('invalid_grant', 'The refresh token is unknown or has expired.');
    return issue(client, grant);
  }
  return oauthError('unsupported_grant_type', 'Use authorization_code or refresh_token.');
}
