import { describe, it, expect, vi, beforeEach } from 'vitest';

const jose = vi.hoisted(() => ({ jwtVerify: vi.fn(), createRemoteJWKSet: vi.fn(() => 'KEYS') }));
vi.mock('jose', () => jose);

import { audiencesFor, parseAnswer, verifiedEmail } from './verify';
import { peekClaims } from './log';

const env = {
  APPLE_AUDIENCES: 'com.johncorser.trove, com.johncorser.trove.signin',
  GOOGLE_IOS_CLIENT_ID: 'ios.apps',
  GOOGLE_WEB_CLIENT_ID: 'web.apps',
};

describe('audiencesFor', () => {
  it('splits Apple audiences and joins the two Google client ids', () => {
    expect(audiencesFor('apple', env)).toEqual([
      'com.johncorser.trove',
      'com.johncorser.trove.signin',
    ]);
    expect(audiencesFor('google', env)).toEqual(['ios.apps', 'web.apps']);
    expect(audiencesFor('google', {})).toEqual([]);
  });
});

describe('parseAnswer', () => {
  it('accepts only {provider, token} with a known provider', () => {
    expect(parseAnswer(JSON.stringify({ provider: 'apple', token: 't' }))).toEqual({
      provider: 'apple',
      token: 't',
    });
    expect(parseAnswer(JSON.stringify({ provider: 'github', token: 't' }))).toBeNull();
    expect(parseAnswer('not json')).toBeNull();
    expect(parseAnswer(undefined)).toBeNull();
  });
});

describe('verifiedEmail', () => {
  beforeEach(() => jose.jwtVerify.mockReset());
  it('returns the lower-cased email when the token verifies', async () => {
    jose.jwtVerify.mockResolvedValue({
      payload: { email: 'Who@Example.com', email_verified: true },
    });
    expect(await verifiedEmail({ provider: 'apple', token: 't' }, env)).toBe('who@example.com');
    expect(jose.jwtVerify).toHaveBeenCalledWith('t', 'KEYS', {
      issuer: 'https://appleid.apple.com',
      audience: ['com.johncorser.trove', 'com.johncorser.trove.signin'],
    });
  });
  it('is null for a bad signature, an unverified email, a missing email, or no audiences', async () => {
    jose.jwtVerify.mockRejectedValue(new Error('bad sig'));
    expect(await verifiedEmail({ provider: 'google', token: 't' }, env)).toBeNull();
    jose.jwtVerify.mockResolvedValue({ payload: { email: 'a@b.c', email_verified: 'false' } });
    expect(await verifiedEmail({ provider: 'google', token: 't' }, env)).toBeNull();
    jose.jwtVerify.mockResolvedValue({ payload: {} });
    expect(await verifiedEmail({ provider: 'google', token: 't' }, env)).toBeNull();
    expect(await verifiedEmail({ provider: 'google', token: 't' }, {})).toBeNull();
  });
});

describe('peekClaims', () => {
  it('decodes the payload without verifying, and tolerates junk', () => {
    const body = Buffer.from(JSON.stringify({ iss: 'i', aud: 'a', email: 'e' })).toString(
      'base64url',
    );
    expect(peekClaims(`h.${body}.s`)).toEqual({ iss: 'i', aud: 'a', email: 'e' });
    expect(peekClaims('junk')).toEqual({});
  });
});
