import type { Schema } from '../../data/resource';
import { dataClient } from '../mail/data';
import { runtimeEnv } from '../mail/env';
import { connectMailbox } from '../mail/connect';
import { ownerOf } from '../mail/handlers';
import { openImap, withSession } from '../mail/imapSession';

/** connectImap(host, port, username, password, displayName): prove the login
 * works, then create the mailbox and pull once. */
export const handler: Schema['connectImap']['functionHandler'] = async (event) => {
  const identity = event.identity as { sub: string; username: string };
  const { host, port, username, password, displayName } = event.arguments;
  const acct = { host, port, username, password };
  await withSession(
    () => openImap(acct),
    async (c) => {
      await c.mailboxOpen('INBOX');
    },
  );
  const client = await dataClient(runtimeEnv());
  return connectMailbox(
    client,
    ownerOf(identity),
    { provider: 'IMAP', address: username.toLowerCase(), displayName },
    { imapHost: host, imapPort: port, imapUser: username, imapPassword: password },
    { clientId: '', clientSecret: '' },
  );
};
