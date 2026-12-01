import { dataClient } from '../mail/data';
import { googleApp, runtimeEnv } from '../mail/env';
import { ownerOf } from '../mail/handlers';
import { providerOf } from '../mail/mailboxProvider';
import { countNuke, runNuke } from '../mail/nuke';

/** AppSync's Lambda event names the field at the TOP level (`fieldName`);
 * `info.fieldName` is the shape of a different resolver kind. Reading the
 * wrong one once sent a preview COUNT down the archive path — the clean-up ran
 * when the person had only looked at the number. So: the destructive branch
 * is taken only when the field is named `nukeMailbox`, explicitly; anything
 * else, including a shape we did not foresee, counts. */
export interface NukeEvent {
  arguments: { mailboxId: string; before: string };
  identity: { sub: string; username: string };
  fieldName?: string;
  info?: { fieldName?: string };
}

export const fieldOf = (event: NukeEvent): string | undefined =>
  event.fieldName ?? event.info?.fieldName;

/** nukeMailbox(mailboxId, before): archive everything in the caller's mailbox
 * received before `before`, at the provider and here, kept mail excepted;
 * returns the local ids (Undo). countNuke(...) says how many that would be —
 * the provider's own count, so the preview is true for a mailbox Trove has
 * only partly pulled. */
export const handler = async (event: NukeEvent): Promise<string[] | number> => {
  const { mailboxId, before } = event.arguments;
  const owner = ownerOf(event.identity);
  const env = runtimeEnv();
  const client = await dataClient(env);
  const provider = await providerOf(client, mailboxId, googleApp(env));
  if (fieldOf(event) === 'nukeMailbox') return runNuke(client, owner, mailboxId, before, provider);
  return countNuke(client, owner, mailboxId, before, provider);
};
