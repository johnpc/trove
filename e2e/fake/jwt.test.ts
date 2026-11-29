import { describe, it, expect } from 'vitest';
import { mintTokens, subFromToken } from './jwt';

describe('fake jwt', () => {
  it('mints decodable tokens and reads the sub back', () => {
    const t = mintTokens({ sub: 'u1', email: 'a@b.c' }, 'client', 1_700_000_000_000);
    expect(subFromToken(t.AccessToken)).toBe('u1');
    expect(subFromToken(t.IdToken)).toBe('u1');
    const payload = JSON.parse(Buffer.from(t.IdToken.split('.')[1], 'base64url').toString());
    expect(payload.email).toBe('a@b.c');
    expect(payload.exp - payload.iat).toBe(86_400);
    expect(subFromToken(undefined)).toBeNull();
    expect(subFromToken('not-a-token')).toBeNull();
    expect(subFromToken('a.!!!.c')).toBeNull();
  });
});
