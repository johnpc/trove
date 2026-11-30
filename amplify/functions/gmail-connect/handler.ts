import type { Schema } from '../../data/resource';
import { connectMailbox } from '../mail/connect';
import { dataClient } from '../mail/data';
import { googleApp, runtimeEnv } from '../mail/env';
import { gmailAccountFrom } from '../mail/gmailAccount';
import { exchangeCode } from '../mail/gmailAuth';
import { ownerOf } from '../mail/handlers';

/** connectGmail(code, redirectUri): trade the code for a refresh token, read
 * the account's email from the id token, create the mailbox, pull once. */
export const handler: Schema['connectGmail']['functionHandler'] = async (event) => {
  const env = runtimeEnv();
  const google = googleApp(env);
  const identity = event.identity as { sub: string; username: string };
  const account = gmailAccountFrom(
    await exchangeCode(google, event.arguments.code, event.arguments.redirectUri),
  );
  const client = await dataClient(env);
  return connectMailbox(
    client,
    ownerOf(identity),
    { provider: 'GMAIL', address: account.address, displayName: account.address.split('@')[0] },
    { refreshToken: account.refreshToken },
    google,
  );
};
