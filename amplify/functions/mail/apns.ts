import { createSign } from 'node:crypto';
import http2 from 'node:http2';
import type { Push } from './pushPlan';

/** Apple's push service, token-authenticated: an ES256 JWT signed with the
 * team's APNs key (.p8), reused for up to 50 minutes (Apple refuses tokens
 * older than an hour and throttles ones minted too often). */
export interface ApnsConfig {
  key: string;
  keyId: string;
  teamId: string;
  topic: string;
  host: string;
}

export interface ApnsResult {
  status: number;
  /** Apple's reason on a refusal ("BadDeviceToken", "Unregistered", …). */
  reason: string | null;
}

const TOKEN_TTL_MS = 50 * 60_000;
let cached: { jwt: string; at: number } | null = null;

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');

export function providerToken(cfg: ApnsConfig, now = Date.now()): string {
  if (cached && now - cached.at < TOKEN_TTL_MS) return cached.jwt;
  const head = `${b64({ alg: 'ES256', kid: cfg.keyId })}.${b64({ iss: cfg.teamId, iat: Math.floor(now / 1000) })}`;
  const sig = createSign('SHA256').update(head).sign({ key: cfg.key, dsaEncoding: 'ieee-p1363' });
  cached = { jwt: `${head}.${sig.toString('base64url')}`, at: now };
  return cached.jwt;
}

interface Aps {
  alert?: { title: string; body: string };
  sound?: string;
  'thread-id'?: string;
  badge?: number;
}

/** The aps payload: a banner with sound, or a badge alone. */
export function payloadOf(push: Push): string {
  const aps: Aps = {};
  if (push.alert)
    Object.assign(aps, { alert: push.alert, sound: 'default', 'thread-id': push.collapseId });
  if (push.badge !== null) aps.badge = push.badge;
  return JSON.stringify(push.messageId ? { aps, messageId: push.messageId } : { aps });
}

/** A device token Apple says is gone for good: forget it. */
export const deadToken = (r: ApnsResult) =>
  r.status === 410 || (r.status === 400 && r.reason === 'BadDeviceToken');

/** Send one notification to one device. */
export function sendPush(cfg: ApnsConfig, token: string, push: Push): Promise<ApnsResult> {
  return new Promise((resolve, reject) => {
    const session = http2.connect(`https://${cfg.host}`);
    session.on('error', reject);
    const req = session.request({
      ':method': 'POST',
      ':path': `/3/device/${token}`,
      authorization: `bearer ${providerToken(cfg)}`,
      'apns-topic': cfg.topic,
      'apns-push-type': 'alert',
      'apns-collapse-id': push.collapseId,
      'content-type': 'application/json',
    });
    let status = 0;
    let body = '';
    req.on('response', (h) => (status = Number(h[':status'])));
    req.on('data', (d: Buffer) => (body += d.toString()));
    req.on('end', () => {
      session.close();
      const reason = body ? ((JSON.parse(body) as { reason?: string }).reason ?? null) : null;
      resolve({ status, reason });
    });
    req.on('error', reject);
    req.end(payloadOf(push));
  });
}

/** Tests only: forget the cached provider token. */
export const resetProviderToken = () => void (cached = null);
