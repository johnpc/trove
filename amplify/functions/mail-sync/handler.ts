import { dataClient } from '../mail/data';
import { googleApp, runtimeEnv } from '../mail/env';
import { syncAll } from '../mail/handlers';
import { apnsFromEnv, notifyOwners } from '../mail/notifyOwners';

/** Scheduled every five minutes: sync every connected mailbox, then tell
 * people about what arrived, the way each of their phones asked. */
export const handler = async () => {
  const env = runtimeEnv();
  const client = await dataClient(env);
  const fresh = await syncAll(client, googleApp(env));
  await notifyOwners(client, fresh, apnsFromEnv(env), new Date());
};
