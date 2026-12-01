import { dataClient } from '../mail/data';
import { googleApp, runtimeEnv } from '../mail/env';
import { ownerOf } from '../mail/handlers';
import { providerOf } from '../mail/mailboxProvider';
import { countNuke, runNuke } from '../mail/nuke';
import { deleteAccount } from '../mail/deleteAccount';
import { removeMailbox } from '../mail/removeMailbox';

/** AppSync's Lambda event names the field at the TOP level (`fieldName`);
 * `info.fieldName` is the shape of a different resolver kind. Reading the
 * wrong one once sent a preview COUNT down the archive path — the clean-up ran
 * when the person had only looked at the number. So: the destructive branch
 * is taken only when the field is named `nukeMailbox`, explicitly; anything
 * else, including a shape we did not foresee, counts. */
export interface NukeEvent {
  arguments: { mailboxId?: string; before?: string };
  identity: { sub: string; username: string };
  fieldName?: string;
  info?: { fieldName?: string };
}

export const fieldOf = (event: NukeEvent): string | undefined =>
  event.fieldName ?? event.info?.fieldName;

/** deleteAccount(): every mailbox of the caller's and their known senders leave
 * Trove (the client deletes the sign-in itself right after).
 * removeMailbox(mailboxId): the mailbox and all its rows leave Trove.
 * nukeMailbox(mailboxId, before): archive everything in the caller's mailbox
 * received before `before`, at the provider and here, kept mail excepted;
 * returns the local ids (Undo). countNuke(...) says how many that would be —
 * the provider's own count, so the preview is true for a mailbox Trove has
 * only partly pulled. */
export const handler = async (event: NukeEvent): Promise<string[] | number | boolean> => {
  const { mailboxId = '', before = '' } = event.arguments;
  const owner = ownerOf(event.identity);
  const env = runtimeEnv();
  const client = await dataClient(env);
  const field = fieldOf(event);
  if (field === 'deleteAccount') return deleteAccount(client, owner);
  // Removing needs no provider: a mailbox whose credentials no longer work
  // (the reason to remove it) must still be removable.
  if (field === 'removeMailbox') return removeMailbox(client, owner, mailboxId);
  const provider = await providerOf(client, mailboxId, googleApp(env));
  if (field === 'nukeMailbox') return runNuke(client, owner, mailboxId, before, provider);
  return countNuke(client, owner, mailboxId, before, provider);
};
