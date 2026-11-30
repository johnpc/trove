import { describe, it, expect } from 'vitest';
import { gmailAccountFrom } from './gmailAccount';

const idToken = (email?: string) =>
  `h.${Buffer.from(JSON.stringify(email ? { email } : {})).toString('base64url')}.s`;

describe('gmailAccountFrom', () => {
  it('reads the lower-cased email and the refresh token', () => {
    expect(
      gmailAccountFrom({
        access_token: 'a',
        refresh_token: 'r',
        id_token: idToken('Me@Gmail.com'),
      }),
    ).toEqual({ address: 'me@gmail.com', refreshToken: 'r' });
  });
  it('refuses without offline access or without an email claim', () => {
    expect(() => gmailAccountFrom({ access_token: 'a', id_token: idToken('me@x.io') })).toThrow(
      'offline access',
    );
    expect(() =>
      gmailAccountFrom({ access_token: 'a', refresh_token: 'r', id_token: idToken() }),
    ).toThrow('account email');
    expect(() =>
      gmailAccountFrom({ access_token: 'a', refresh_token: 'r', id_token: 'junk' }),
    ).toThrow('account email');
    expect(() => gmailAccountFrom({ access_token: 'a', refresh_token: 'r' })).toThrow(
      'account email',
    );
  });
});
