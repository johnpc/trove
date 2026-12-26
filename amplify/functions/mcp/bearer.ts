/** The gate on /mcp: a bearer token the connector issued, unexpired. Anything
 * else is 401 with the pointer a client needs to go and get one. */
import { byAccess, patchGrant, type Grant, type GrantClient } from './grants';
import { json } from './httpEvent';
import { expired, sha256 } from './tokens';

export const unauthorized = (issuer: string, reason = 'A bearer token is required.'): Response =>
  json(
    401,
    { error: 'invalid_token', error_description: reason },
    {
      'www-authenticate': `Bearer resource_metadata="${issuer}/.well-known/oauth-protected-resource"`,
    },
  );

/** The grant behind the request's token, or null. A use is stamped (once a
 * minute at most) so an owner can see a client is alive. */
export async function grantOf(client: GrantClient, req: Request): Promise<Grant | null> {
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;
  const grant = await byAccess(client, sha256(token));
  if (!grant || expired(grant.accessExpiresAt)) return null;
  const last = grant.lastUsedAt ? Date.parse(grant.lastUsedAt) : 0;
  if (Date.now() - last > 60_000)
    await patchGrant(client, grant.id, { lastUsedAt: new Date().toISOString() }).catch(
      () => undefined,
    );
  return grant;
}
