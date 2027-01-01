import { dataClient } from '../mail/data';
import { googleApp, runtimeEnv } from '../mail/env';
import { ownerOf, syncAll } from '../mail/handlers';
import { apnsFromEnv, notifyOwners } from '../mail/notifyOwners';
import { syncOwned } from '../mail/syncOwned';

/** The schedule hands over an EventBridge event (no caller); AppSync hands over
 * the `syncNow` mutation, with the person who asked. */
export interface SyncEvent {
  identity?: { sub: string; username: string } | null;
}

/** Scheduled every quarter hour: sync every connected mailbox, then tell
 * people about what arrived, the way each of their phones asked.
 * Called as `syncNow`: the caller's mailboxes only, right now, and no push —
 * they are looking at the list. Answers how many messages arrived. */
export const handler = async (event: SyncEvent = {}): Promise<number> => {
  const env = runtimeEnv();
  const client = await dataClient(env);
  const google = googleApp(env);
  if (event?.identity) return (await syncOwned(client, google, ownerOf(event.identity))).length;
  const fresh = await syncAll(client, google);
  await notifyOwners(client, fresh, apnsFromEnv(env), new Date());
  return fresh.length;
};
