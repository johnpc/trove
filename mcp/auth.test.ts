import { describe, expect, it } from 'vitest';
import { credentialsFrom, secondsLeft, tokenSource } from './auth';

const ep = { graphqlUrl: 'http://x/graphql', cognitoUrl: 'http://x/cognito', clientId: 'c1' };
const jwt = (exp: number) => `h.${Buffer.from(JSON.stringify({ exp })).toString('base64url')}.s`;

describe('credentialsFrom', () => {
  it('prefers a refresh token, then a password, and says what is missing', () => {
    expect(credentialsFrom({ TROVE_REFRESH_TOKEN: 'r', TROVE_USERNAME: 'u' })).toEqual({
      refreshToken: 'r',
    });
    expect(credentialsFrom({ TROVE_USERNAME: 'u', TROVE_PASSWORD: 'p' })).toEqual({
      username: 'u',
      password: 'p',
    });
    expect(() => credentialsFrom({})).toThrow(/TROVE_REFRESH_TOKEN/);
  });
});

describe('secondsLeft', () => {
  it('reads exp from the token, 0 for garbage', () => {
    const now = 1_700_000_000_000;
    expect(secondsLeft(jwt(1_700_000_600), now)).toBe(600);
    expect(secondsLeft('nope', now)).toBe(0);
  });
});

describe('tokenSource', () => {
  it('signs in with the refresh token, reuses the token while it lives, and signs in again near expiry', async () => {
    const exps = [Math.floor(Date.now() / 1000) + 60, Math.floor(Date.now() / 1000) + 3600];
    const calls: string[] = [];
    const fetchImpl: typeof fetch = async (_url, init) => {
      calls.push(String(init?.body));
      return Response.json({ AuthenticationResult: { AccessToken: jwt(exps.shift() ?? 0) } });
    };
    const token = tokenSource(ep, { refreshToken: 'r1' }, fetchImpl);
    const first = await token();
    // 60 s left is within the 120 s margin: the next ask signs in again.
    const second = await token();
    expect(second).not.toBe(first);
    expect(await token()).toBe(second);
    expect(calls).toHaveLength(2);
    expect(JSON.parse(calls[0])).toMatchObject({
      ClientId: 'c1',
      AuthFlow: 'REFRESH_TOKEN_AUTH',
      AuthParameters: { REFRESH_TOKEN: 'r1' },
    });
  });

  it('uses USER_PASSWORD_AUTH for a password, and reports a refusal in words', async () => {
    let sent = '';
    const fetchImpl: typeof fetch = async (_url, init) => {
      sent = String(init?.body);
      return Response.json({ message: 'Incorrect username or password.' }, { status: 400 });
    };
    await expect(tokenSource(ep, { username: 'u', password: 'p' }, fetchImpl)()).rejects.toThrow(
      'Trove sign-in failed: Incorrect username or password.',
    );
    expect(JSON.parse(sent).AuthFlow).toBe('USER_PASSWORD_AUTH');
  });
});
