import { dataClient } from '../mail/data';
import { googleApp, runtimeEnv } from '../mail/env';
import { ownerOf } from '../mail/handlers';
import { providerOf } from '../mail/mailboxProvider';
import { countNuke, runNuke } from '../mail/nuke';

interface Event {
  arguments: { mailboxId: string; before: string };
  identity: { sub: string; username: string };
  info?: { fieldName?: string };
}

/** nukeMailbox(mailboxId, before): archive everything in the caller's mailbox
 * received before `before`, at the provider and here, kept mail excepted;
 * returns the local ids (Undo). countNuke(...) says how many that would be —
 * the provider's own count, so the preview is true for a mailbox Trove has
 * only partly pulled. */
export const handler = async (event: Event): Promise<string[] | number> => {
  const { mailboxId, before } = event.arguments;
  const owner = ownerOf(event.identity);
  const env = runtimeEnv();
  const client = await dataClient(env);
  const provider = await providerOf(client, mailboxId, googleApp(env));
  if (event.info?.fieldName === 'countNuke')
    return countNuke(client, owner, mailboxId, before, provider);
  return runNuke(client, owner, mailboxId, before, provider);
};
