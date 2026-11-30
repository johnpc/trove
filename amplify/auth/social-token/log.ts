import type { SocialAnswer } from './verify';

/** Unverified peek at a token's claims, for the rejection log only. */
export function peekClaims(token: string): {
  iss?: string;
  aud?: string | string[];
  email?: string;
} {
  try {
    const body = token.split('.')[1] ?? '';
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return {};
  }
}

/** Logs why a token was turned down (never the token itself) and yields null,
 * so a misconfigured audience or a provider quirk shows up in CloudWatch. */
export function logRejection(answer: SocialAnswer, audience: string[], reason: string): null {
  const { iss, aud, email } = peekClaims(answer.token);
  console.warn('social-token rejected', {
    provider: answer.provider,
    reason,
    iss,
    aud,
    email,
    audience,
  });
  return null;
}
