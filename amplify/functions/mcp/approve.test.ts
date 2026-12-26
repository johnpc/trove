import { describe, expect, it } from 'vitest';
import { approveMcp } from './approve';
import { fakeGrants } from './fakeGrants';
import { sha256 } from './tokens';

const C = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';
const args = {
  clientId: 'cl',
  redirectUri: 'https://claude.ai/api/mcp/auth_callback',
  codeChallenge: C,
  refreshToken: 'rt',
  label: 'Claude',
};

describe('approveMcp', () => {
  it('records the grant with the hashed code and the session, and returns the code', async () => {
    const { client, rows } = fakeGrants();
    const code = await approveMcp(client, 'me::me', args);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      owner: 'me::me',
      label: 'Claude',
      clientId: 'cl',
      codeHash: sha256(code),
      codeChallenge: C,
      cognitoRefreshToken: 'rt',
    });
    expect(rows[0].codeHash).not.toBe(code);
    expect(Date.parse(rows[0].codeExpiresAt ?? '')).toBeGreaterThan(Date.now());
  });

  it('refuses a foreign redirect, a missing challenge, an empty session', async () => {
    const { client, rows } = fakeGrants();
    await expect(
      approveMcp(client, 'me', { ...args, redirectUri: 'https://evil.example/cb' }),
    ).rejects.toThrow('not allowed');
    await expect(approveMcp(client, 'me', { ...args, codeChallenge: 'short' })).rejects.toThrow(
      'PKCE',
    );
    await expect(approveMcp(client, 'me', { ...args, refreshToken: '' })).rejects.toThrow(
      'No session',
    );
    expect(rows).toHaveLength(0);
  });
});
