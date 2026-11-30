import type { Schema } from '../../data/resource';
import { dataClient, fail } from '../mail/data';
import { googleApp, runtimeEnv } from '../mail/env';
import { ownerOf } from '../mail/handlers';
import { rememberRecipients, runSend } from '../mail/runSend';
import { senderFor } from '../mail/senders';
import { makeStore } from '../mail/store';

/** sendMail(mailboxId, to, subject, body, inReplyTo?, threadId?): send from the
 * caller's mailbox over its provider (Gmail API / SMTP + a Sent copy), then
 * remember new recipients as people they have written to. */
export const handler: Schema['sendMail']['functionHandler'] = async (event) => {
  const identity = event.identity as { sub: string; username: string };
  const owner = ownerOf(identity);
  const env = runtimeEnv();
  const client = await dataClient(env);
  const { mailboxId, threadId } = event.arguments;
  const store = makeStore(client);
  return runSend(client, owner, event.arguments, {
    sender: async () => {
      const secrets = await client.models.MailboxSecret.listMailboxSecretByMailboxId({ mailboxId });
      fail(secrets.errors);
      return senderFor(secrets.data[0] ?? null, googleApp(env), threadId ?? null);
    },
    noteRecipient: rememberRecipients(await store.knownSenderAddresses(owner), (o, a, n) =>
      store.upsertKnownSender(o, a, n),
    ),
  });
};
