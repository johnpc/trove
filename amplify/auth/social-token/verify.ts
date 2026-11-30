import { createRemoteJWKSet, jwtVerify } from 'jose';
import { logRejection } from './log';

/** Which native sign-in sheet produced the identity token. */
export type Provider = 'apple' | 'google';

/** The answer a native client sends: the provider and its raw identity token. */
export interface SocialAnswer {
  provider: Provider;
  token: string;
}

const ISSUERS: Record<Provider, { jwks: string; issuer: string | string[] }> = {
  apple: { jwks: 'https://appleid.apple.com/auth/keys', issuer: 'https://appleid.apple.com' },
  google: {
    jwks: 'https://www.googleapis.com/oauth2/v3/certs',
    issuer: ['https://accounts.google.com', 'accounts.google.com'],
  },
};

const jwksCache = new Map<Provider, ReturnType<typeof createRemoteJWKSet>>();
function keys(provider: Provider) {
  let set = jwksCache.get(provider);
  if (!set) {
    set = createRemoteJWKSet(new URL(ISSUERS[provider].jwks));
    jwksCache.set(provider, set);
  }
  return set;
}

/** Audiences a token may be minted for: the iOS app (native sheets) and the web clients. */
export function audiencesFor(provider: Provider, env: NodeJS.ProcessEnv): string[] {
  const raw =
    provider === 'apple'
      ? (env.APPLE_AUDIENCES ?? '')
      : [env.GOOGLE_IOS_CLIENT_ID, env.GOOGLE_WEB_CLIENT_ID].join(',');
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Parses the challenge answer; null when it is not the shape we issue. */
export function parseAnswer(raw: string | undefined): SocialAnswer | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<SocialAnswer>;
    if ((v.provider === 'apple' || v.provider === 'google') && typeof v.token === 'string') {
      return { provider: v.provider, token: v.token };
    }
  } catch {
    /* not JSON */
  }
  return null;
}

/** Verifies the provider's identity token (signature, issuer, audience, expiry)
 * and returns the email it asserts, lower-cased; null when anything is off.
 * Rejections are logged with their reason (never the token) so a misconfigured
 * audience or a provider quirk is visible in CloudWatch, not a guessing game. */
export async function verifiedEmail(
  answer: SocialAnswer,
  env: NodeJS.ProcessEnv = process.env,
): Promise<string | null> {
  const audience = audiencesFor(answer.provider, env);
  const reject = (reason: string) => logRejection(answer, audience, reason);
  if (audience.length === 0) return reject('no audiences configured');
  try {
    const { payload } = await jwtVerify(answer.token, keys(answer.provider), {
      issuer: ISSUERS[answer.provider].issuer,
      audience,
    });
    const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : null;
    const verified = payload.email_verified;
    if (!email) return reject('no email claim');
    if (verified === false || verified === 'false') return reject('email not verified');
    return email;
  } catch (e) {
    return reject(e instanceof Error ? `${e.name}: ${e.message}` : String(e));
  }
}
