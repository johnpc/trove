import type { Schema } from '../../data/resource';
import { dataClient, fail } from '../mail/data';
import { googleApp, runtimeEnv } from '../mail/env';
import { ownerOf } from '../mail/handlers';
import { runSend } from '../mail/runSend';
import { senderFor } from '../mail/senders';
import { makeStore } from '../mail/store';

/** sendMail(mailboxId, to, subject, body, inReplyTo?): send from the caller's
 * mailbox over its provider (Gmail API / SMTP), then remember the recipients
 * as people they have written to, so their replies are kept by default. */
export const handler: Schema['sendMail']['functionHandler'] = async (event) => {
  const identity = event.identity as { sub: string; username: string };
  const env = runtimeEnv();
  const client = await dataClient(env);
  const { mailboxId } = event.arguments;
  const secrets = await client.models.MailboxSecret.listMailboxSecretByMailboxId({ mailboxId });
  fail(secrets.errors);
  const store = makeStore(client);
  return runSend(client, ownerOf(identity), event.arguments, {
    sender: await senderFor(secrets.data[0] ?? null, googleApp(env)),
    noteRecipient: (owner, address, name) => store.upsertKnownSender(owner, address, name),
  });
};
