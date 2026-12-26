import { describe, expect, it } from 'vitest';
import { approveMcp } from './approve';
import { fakeGrants } from './fakeGrants';
import { tokenEndpoint } from './token';
import { sha256 } from './tokens';

const VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
const C = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';
const REDIRECT = 'https://claude.ai/api/mcp/auth_callback';

async function granted() {
  const f = fakeGrants();
  const code = await approveMcp(f.client, 'me::me', {
    clientId: 'cl',
    redirectUri: REDIRECT,
    codeChallenge: C,
    refreshToken: 'rt',
  });
  return { ...f, code };
}

describe('tokenEndpoint', () => {
  it('trades a code with its verifier for tokens, stores only hashes, and spends the code', async () => {
    const { client, rows, code } = await granted();
    const r = await tokenEndpoint(client, {
      grant_type: 'authorization_code',
      code,
      code_verifier: VERIFIER,
      redirect_uri: REDIRECT,
    });
    expect(r.status).toBe(200);
    const { access_token, refresh_token, token_type, expires_in } = r.body as Record<
      string,
      string
    >;
    expect(token_type).toBe('Bearer');
    expect(Number(expires_in)).toBe(86400);
    expect(rows[0].accessHash).toBe(sha256(access_token));
    expect(rows[0].refreshHash).toBe(sha256(refresh_token));
    expect(rows[0].codeHash).toBeNull();
    const again = await tokenEndpoint(client, {
      grant_type: 'authorization_code',
      code,
      code_verifier: VERIFIER,
    });
    expect(again.status).toBe(400);
  });

  it('refuses a wrong verifier, a wrong redirect, an unknown or stale code', async () => {
    const { client, rows, code } = await granted();
    expect(
      (
        await tokenEndpoint(client, {
          grant_type: 'authorization_code',
          code,
          code_verifier: 'x'.repeat(43),
        })
      ).body.error,
    ).toBe('invalid_grant');
    expect(
      (
        await tokenEndpoint(client, {
          grant_type: 'authorization_code',
          code,
          code_verifier: VERIFIER,
          redirect_uri: 'https://claude.com/api/mcp/auth_callback',
        })
      ).body.error_description,
    ).toContain('redirect');
    expect(
      (
        await tokenEndpoint(client, {
          grant_type: 'authorization_code',
          code: 'nope',
          code_verifier: VERIFIER,
        })
      ).status,
    ).toBe(400);
    rows[0].codeExpiresAt = new Date(Date.now() - 1).toISOString();
    expect(
      (
        await tokenEndpoint(client, {
          grant_type: 'authorization_code',
          code,
          code_verifier: VERIFIER,
        })
      ).body.error_description,
    ).toContain('expired');
    expect((await tokenEndpoint(client, { grant_type: 'password' })).body.error).toBe(
      'unsupported_grant_type',
    );
  });

  it('a refresh token rotates: the old one is spent, the new pair works', async () => {
    const { client, code } = await granted();
    const first = (
      await tokenEndpoint(client, {
        grant_type: 'authorization_code',
        code,
        code_verifier: VERIFIER,
      })
    ).body as Record<string, string>;
    const second = await tokenEndpoint(client, {
      grant_type: 'refresh_token',
      refresh_token: first.refresh_token,
    });
    expect(second.status).toBe(200);
    expect(second.body.access_token).not.toBe(first.access_token);
    expect(
      (
        await tokenEndpoint(client, {
          grant_type: 'refresh_token',
          refresh_token: first.refresh_token,
        })
      ).status,
    ).toBe(400);
  });
});
