import { describe, expect, it } from 'vitest';
import { expired, expiresAt, pkceMatches, randomToken, sha256 } from './tokens';

describe('tokens', () => {
  it('mints distinct URL-safe tokens and hashes them one way', () => {
    const a = randomToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(randomToken()).not.toBe(a);
    expect(sha256('x')).toBe(sha256('x'));
    expect(sha256('x')).not.toBe(sha256('y'));
  });

  it('PKCE S256 matches the verifier to its challenge, within RFC lengths', () => {
    const verifier = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
    expect(pkceMatches(verifier, 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM')).toBe(true);
    expect(pkceMatches(verifier, 'nope')).toBe(false);
    expect(pkceMatches('short', sha256('short'))).toBe(false);
  });

  it('expiry is absolute and a missing stamp counts as expired', () => {
    const now = 1_700_000_000_000;
    expect(expiresAt(1000, now)).toBe(new Date(now + 1000).toISOString());
    expect(expired(expiresAt(1000, now), now)).toBe(false);
    expect(expired(expiresAt(1000, now), now + 1000)).toBe(true);
    expect(expired(null)).toBe(true);
  });
});
