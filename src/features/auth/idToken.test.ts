import { describe, it, expect } from 'vitest';
import { emailFromIdToken } from './idToken';

const jwt = (payload: object) =>
  `h.${btoa(JSON.stringify(payload)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')}.s`;

describe('emailFromIdToken', () => {
  it('reads and lower-cases the email claim', () => {
    expect(emailFromIdToken(jwt({ email: 'Me@Privaterelay.appleid.com' }))).toBe(
      'me@privaterelay.appleid.com',
    );
  });
  it('is null without an email claim or for a non-JWT', () => {
    expect(emailFromIdToken(jwt({ sub: 'x' }))).toBeNull();
    expect(emailFromIdToken('garbage')).toBeNull();
    expect(emailFromIdToken('a.!!!.c')).toBeNull();
  });
});
