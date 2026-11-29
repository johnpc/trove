/** Unsigned-but-well-formed JWTs. The Amplify client decodes tokens; it never
 * verifies signatures, so a constant signature is enough for a fake. */
const b64url = (s: string) => Buffer.from(s).toString('base64url');

export interface FakeUser {
  sub: string;
  email: string;
}

export interface Tokens {
  AccessToken: string;
  IdToken: string;
  RefreshToken: string;
  ExpiresIn: number;
  TokenType: 'Bearer';
}

const DAY = 86_400;

function jwt(payload: Record<string, string | number | string[]>): string {
  const header = b64url(JSON.stringify({ alg: 'HS256', kid: 'fake', typ: 'JWT' }));
  return `${header}.${b64url(JSON.stringify(payload))}.fakesignature`;
}

export function mintTokens(user: FakeUser, clientId: string, now = Date.now()): Tokens {
  const iat = Math.floor(now / 1000);
  const base = {
    sub: user.sub,
    iat,
    exp: iat + DAY,
    iss: 'http://127.0.0.1:8097/cognito',
    auth_time: iat,
  };
  return {
    AccessToken: jwt({
      ...base,
      client_id: clientId,
      token_use: 'access',
      username: user.email,
      scope: 'aws.cognito.signin.user.admin',
      'cognito:groups': ['editors'],
    }),
    IdToken: jwt({
      ...base,
      aud: clientId,
      token_use: 'id',
      email: user.email,
      email_verified: 'true',
      'cognito:username': user.email,
      'cognito:groups': ['editors'],
    }),
    RefreshToken: `fake-refresh-${user.sub}`,
    ExpiresIn: DAY,
    TokenType: 'Bearer',
  };
}

/** The `sub` claim from a token the client sent back (header-less safe). */
export function subFromToken(token: string | undefined): string | null {
  const payload = token?.split('.')[1];
  if (!payload) return null;
  try {
    const sub = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')).sub;
    return typeof sub === 'string' ? sub : null;
  } catch {
    return null;
  }
}
