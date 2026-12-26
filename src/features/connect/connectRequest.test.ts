import { describe, expect, it } from 'vitest';
import { callbackUrl, parseConnectRequest } from './connectRequest';

const C = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';
const ok = `?client_id=abc&response_type=code&redirect_uri=${encodeURIComponent('https://claude.ai/api/mcp/auth_callback')}&state=s1&code_challenge=${C}&code_challenge_method=S256`;

describe('parseConnectRequest', () => {
  it('reads a Claude request and names the client', () => {
    const r = parseConnectRequest(ok);
    expect(r).toEqual({
      clientId: 'abc',
      redirectUri: 'https://claude.ai/api/mcp/auth_callback',
      state: 's1',
      codeChallenge: C,
      clientName: 'Claude',
    });
    expect('error' in r ? '' : callbackUrl(r, 'code1')).toBe(
      'https://claude.ai/api/mcp/auth_callback?code=code1&state=s1',
    );
  });

  it('refuses what cannot be approved: no PKCE, an unknown redirect, a missing client', () => {
    expect(parseConnectRequest(ok.replace(`&code_challenge=${C}`, ''))).toEqual({
      error: 'This request has no PKCE challenge, so it cannot be approved.',
    });
    expect(parseConnectRequest(ok.replace('S256', 'plain'))).toHaveProperty('error');
    expect(
      parseConnectRequest(
        ok.replace(
          encodeURIComponent('https://claude.ai/api/mcp/auth_callback'),
          'https%3A%2F%2Fevil.example%2Fcb',
        ),
      ),
    ).toEqual({
      error: 'Trove does not send codes to https://evil.example/cb.',
    });
    expect(parseConnectRequest('?redirect_uri=x')).toHaveProperty('error');
    expect(
      parseConnectRequest(ok.replace('response_type=code', 'response_type=token')),
    ).toHaveProperty('error');
  });

  it('knows a loopback client by a friendlier name', () => {
    const r = parseConnectRequest(
      ok.replace(
        encodeURIComponent('https://claude.ai/api/mcp/auth_callback'),
        'http%3A%2F%2Flocalhost%3A3000%2Fcb',
      ),
    );
    expect('error' in r ? '' : r.clientName).toBe('an app on this computer');
  });
});
