import { generateKeyPairSync, createVerify } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { deadToken, payloadOf, providerToken, resetProviderToken } from './apns';

const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const cfg = {
  key: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
  keyId: 'KEY1234567',
  teamId: 'TEAM123456',
  topic: 'com.johncorser.trove',
  host: 'api.push.apple.com',
};

describe('providerToken', () => {
  beforeEach(() => resetProviderToken());

  it('is an ES256 JWT for the team, verifiable with the key', () => {
    const jwt = providerToken(cfg, Date.parse('2026-12-02T12:00:00Z'));
    const [h, c, s] = jwt.split('.');
    expect(JSON.parse(Buffer.from(h, 'base64url').toString())).toEqual({
      alg: 'ES256',
      kid: 'KEY1234567',
    });
    expect(JSON.parse(Buffer.from(c, 'base64url').toString())).toEqual({
      iss: 'TEAM123456',
      iat: 1796212800,
    });
    const ok = createVerify('SHA256')
      .update(`${h}.${c}`)
      .verify({ key: publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url'));
    expect(ok).toBe(true);
  });

  it('is reused inside 50 minutes and renewed after', () => {
    const t0 = Date.parse('2026-12-02T12:00:00Z');
    const a = providerToken(cfg, t0);
    expect(providerToken(cfg, t0 + 49 * 60_000)).toBe(a);
    expect(providerToken(cfg, t0 + 51 * 60_000)).not.toBe(a);
  });
});

describe('payloadOf', () => {
  it('carries a banner, its sound, its thread and the message to open', () => {
    const p = JSON.parse(
      payloadOf({
        alert: { title: 'Mom', body: 'Hi' },
        badge: 3,
        messageId: 'm1',
        collapseId: 'm-m1',
      }),
    );
    expect(p).toEqual({
      aps: { alert: { title: 'Mom', body: 'Hi' }, sound: 'default', 'thread-id': 'm-m1', badge: 3 },
      messageId: 'm1',
    });
  });

  it('is a badge alone when there is nothing to say', () => {
    expect(
      JSON.parse(payloadOf({ alert: null, badge: 9, messageId: null, collapseId: 'new-mail' })),
    ).toEqual({ aps: { badge: 9 } });
  });
});

describe('deadToken', () => {
  it('forgets a token Apple says is gone, and nothing else', () => {
    expect(deadToken({ status: 410, reason: 'Unregistered' })).toBe(true);
    expect(deadToken({ status: 400, reason: 'BadDeviceToken' })).toBe(true);
    expect(deadToken({ status: 400, reason: 'PayloadTooLarge' })).toBe(false);
    expect(deadToken({ status: 429, reason: 'TooManyRequests' })).toBe(false);
    expect(deadToken({ status: 200, reason: null })).toBe(false);
  });
});
