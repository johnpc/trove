import { dataClient } from '../mail/data';
import { googleApp, runtimeEnv } from '../mail/env';
import { syncAll } from '../mail/handlers';

/** Scheduled every two minutes: sync every connected mailbox. */
export const handler = async () => {
  const env = runtimeEnv();
  await syncAll(await dataClient(env), googleApp(env));
};
