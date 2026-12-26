/** The OAuth tokens the connector mints, and how they are kept: random,
 * URL-safe, and stored only as SHA-256 hashes — a copy of the table reveals
 * nothing a caller could present. */
import { createHash, randomBytes } from 'node:crypto';

export const randomToken = (bytes = 32): string => randomBytes(bytes).toString('base64url');
export const sha256 = (s: string): string => createHash('sha256').update(s).digest('base64url');

/** PKCE S256: the challenge is the base64url SHA-256 of the verifier. */
export const pkceMatches = (verifier: string, challenge: string): boolean =>
  verifier.length >= 43 && verifier.length <= 128 && sha256(verifier) === challenge;

/** How long each token lives. */
export const CODE_TTL_MS = 10 * 60 * 1000;
export const ACCESS_TTL_MS = 24 * 60 * 60 * 1000;
export const REFRESH_TTL_MS = 90 * 24 * 60 * 60 * 1000;

export const expiresAt = (ttl: number, now = Date.now()): string =>
  new Date(now + ttl).toISOString();
export const expired = (iso: string | null | undefined, now = Date.now()): boolean =>
  !iso || Date.parse(iso) <= now;
