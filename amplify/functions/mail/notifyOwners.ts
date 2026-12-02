import { deadToken, sendPush, type ApnsConfig, type ApnsResult } from './apns';
import type { Client } from './data';
import { byOwner, worthTelling, type FreshMail } from './fresh';
import { devicesOf, forgetDevice, unreadCountsOf } from './pushStore';
import { pushFor, type Push } from './pushPlan';

type Send = (cfg: ApnsConfig, token: string, push: Push) => Promise<ApnsResult>;

/** APNs settings from the Lambda environment, or null where it has none (the
 * fake backend, a stack without the key): then nothing is sent, nothing breaks. */
export function apnsFromEnv(env: Record<string, string | undefined>): ApnsConfig | null {
  const { APNS_KEY, APNS_KEY_ID, APNS_TEAM_ID, APNS_TOPIC, APNS_HOST } = env;
  // A secret Amplify could not resolve is left as a placeholder string, not
  // unset (a CI sandbox has no key): anything but a PEM key is no key.
  if (!APNS_KEY?.includes('PRIVATE KEY') || !APNS_KEY_ID || !APNS_TEAM_ID || !APNS_TOPIC)
    return null;
  return {
    key: APNS_KEY,
    keyId: APNS_KEY_ID,
    teamId: APNS_TEAM_ID,
    topic: APNS_TOPIC,
    host: APNS_HOST || 'api.push.apple.com',
  };
}

/** After a sync pass: tell each person about the mail that just arrived, on
 * each of their phones, the way each phone asked (pushPlan). A failed send is
 * logged and never fails the sync; a token Apple says is gone is forgotten. */
export async function notifyOwners(
  client: Client,
  fresh: readonly FreshMail[],
  cfg: ApnsConfig | null,
  now: Date,
  log: (s: string) => void = console.log,
  send: Send = sendPush,
): Promise<void> {
  const news = worthTelling(fresh, now);
  if (!cfg || !news.length) return;
  for (const [owner, mail] of byOwner(news)) {
    const devices = await devicesOf(client, owner);
    if (!devices.length) continue;
    const counts = await unreadCountsOf(client, owner);
    for (const d of devices) {
      const push = pushFor(d, mail, counts);
      if (!push) continue;
      try {
        const r = await send(cfg, d.token, push);
        if (deadToken(r)) await forgetDevice(client, d.id);
        log(`push ${d.id.slice(0, 8)}: ${r.status}${r.reason ? ` ${r.reason}` : ''}`);
      } catch (e) {
        log(`push ${d.id.slice(0, 8)} failed: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }
}
