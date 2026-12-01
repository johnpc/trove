import { allPages } from './data';
import { ownedMailbox } from './ownedMailbox';
import type { NukeCandidate } from './nuke';
import type { NukeClient } from './nukeClient';

const PAGE = { limit: 500 } as const;

/** The caller's rows for this mailbox; refuses a mailbox they do not own. */
export async function ownRows(client: NukeClient, owner: string, mailboxId: string) {
  if (!(await ownedMailbox(client, owner, mailboxId))) throw new Error('Mailbox not found');
  const rows = await allPages(
    () => client.models.Message.listMessageByMailboxId({ mailboxId }, PAGE),
    (nextToken) =>
      client.models.Message.listMessageByMailboxId({ mailboxId }, { ...PAGE, nextToken }),
  );
  return rows.map((r) => ({
    id: r.id,
    externalId: r.externalId ?? null,
    receivedAt: r.receivedAt,
    archivedAt: r.archivedAt ?? null,
    kept: r.kept ?? null,
    folder: r.folder ?? null,
  }));
}

/** Kept inbox rows older than the cutoff, by the provider's id: the one thing
 * the provider-side archive must leave where it is. */
export const keptAt = (rows: NukeCandidate[], before: string) =>
  new Set(
    rows
      .filter((r) => r.kept && !r.archivedAt && !r.folder && r.externalId)
      .filter((r) => Date.parse(r.receivedAt) < Date.parse(before))
      .map((r) => r.externalId as string),
  );
