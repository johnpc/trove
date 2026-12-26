/** approveMcp(...): the signed-in person, on Trove's own connect page, lets a
 * client in. Records the grant with the code (hashed) the client will trade
 * for tokens, and the person's Trove session (their Cognito refresh token) the
 * connector will act with. Returns the code for the page to send back. */
import { createGrant, type GrantClient } from './grants';
import { redirectAllowed } from './redirects';
import { CODE_TTL_MS, expiresAt, randomToken, sha256 } from './tokens';

export interface ApproveArgs {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  refreshToken: string;
  label?: string | null;
}

export async function approveMcp(
  client: GrantClient,
  owner: string,
  args: ApproveArgs,
): Promise<string> {
  if (!redirectAllowed(args.redirectUri)) throw new Error('That redirect address is not allowed.');
  if (!/^[A-Za-z0-9._~-]{43,128}$/.test(args.codeChallenge))
    throw new Error('A PKCE code challenge (S256) is required.');
  if (!args.refreshToken) throw new Error('No session to grant.');
  const code = randomToken();
  await createGrant(client, {
    owner,
    label: args.label?.slice(0, 80) || 'MCP client',
    clientId: args.clientId,
    redirectUri: args.redirectUri,
    codeHash: sha256(code),
    codeChallenge: args.codeChallenge,
    codeExpiresAt: expiresAt(CODE_TTL_MS),
    cognitoRefreshToken: args.refreshToken,
  });
  return code;
}
