import { dataClient } from '../mail/data';
import { googleApp, runtimeEnv } from '../mail/env';
import { ownerOf } from '../mail/handlers';
import type { SendArgs } from '../mail/runSend';
import { senderFor } from '../mail/senders';
import { sendOrLeave } from '../mail/sendOrLeave';
import { makeStore } from '../mail/store';
import { oneClickPost } from '../mail/unsubscribe';

/** AppSync names the field at the top level (see the nuke handler). */
export interface SendEvent {
  arguments: Partial<SendArgs> & { messageId?: string };
  identity: { sub: string; username: string };
  fieldName?: string;
  info?: { fieldName?: string };
}

/** sendMail(...): send from the caller's mailbox over its provider, then
 * remember new recipients. unsubscribe(messageId): leave the list a message
 * came from, the way Mail does. The work is in `sendOrLeave`. */
export const handler = async (event: SendEvent): Promise<boolean | string> => {
  const env = runtimeEnv();
  const client = await dataClient(env);
  const store = makeStore(client);
  return sendOrLeave(
    event.fieldName ?? event.info?.fieldName,
    event.arguments,
    ownerOf(event.identity),
    client,
    googleApp(env),
    {
      senderFor,
      post: oneClickPost,
      knownSenderAddresses: (owner) => store.knownSenderAddresses(owner),
      upsertKnownSender: (o, a, n) => store.upsertKnownSender(o, a, n),
    },
  );
};
