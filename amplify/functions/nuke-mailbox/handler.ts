import type { Schema } from '../../data/resource';
import { dataClient } from '../mail/data';
import { runtimeEnv } from '../mail/env';
import { ownerOf } from '../mail/handlers';
import { runNuke } from '../mail/nuke';

/** nukeMailbox(mailboxId, before): archive every inbox message in the caller's
 * mailbox received before `before`, kept mail excepted. Returns the archived
 * ids (Undo). The sync pushes each archive to the provider on its next run. */
export const handler: Schema['nukeMailbox']['functionHandler'] = async (event) => {
  const identity = event.identity as { sub: string; username: string };
  const { mailboxId, before } = event.arguments;
  return runNuke(await dataClient(runtimeEnv()), ownerOf(identity), mailboxId, before);
};
