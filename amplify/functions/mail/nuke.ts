/** The "nuke": archive every inbox row of one mailbox received before a cutoff. */
import { allPages, fail } from './data';

export interface NukeCandidate {
  id: string;
  receivedAt: string;
  archivedAt: string | null;
}

/** Rows still in the inbox that arrived strictly before the cutoff. A row
 * already archived is never touched, so the job is safe to run twice. */
export function nukeTargets<T extends NukeCandidate>(rows: T[], beforeIso: string): T[] {
  const cutoff = new Date(beforeIso).getTime();
  if (Number.isNaN(cutoff)) throw new Error(`Bad cutoff: ${beforeIso}`);
  return rows.filter((r) => !r.archivedAt && new Date(r.receivedAt).getTime() < cutoff);
}

type Reply<T> = Promise<{ data: T; errors?: readonly { message: string }[] }>;
type Page<T> = Promise<{
  data: T[];
  nextToken?: string | null;
  errors?: readonly { message: string }[];
}>;
type RawRow = { id: string; receivedAt: string; archivedAt?: string | null };

/** The slice of the data client the nuke needs; tests fake it. */
export interface NukeClient {
  models: {
    Mailbox: { get(input: { id: string }): Reply<{ owner?: string | null } | null> };
    Message: {
      listMessageByMailboxId(
        key: { mailboxId: string },
        opts: { limit: number; nextToken?: string },
      ): Page<RawRow>;
      update(input: { id: string; archivedAt: string }): Reply<object | null>;
    };
  };
}

const PAGE = { limit: 500 } as const;

/** Archive the caller's matching rows; returns how many. Refuses a mailbox the
 * caller does not own (the owner stamp must match). */
export async function runNuke(
  client: NukeClient,
  owner: string,
  mailboxId: string,
  before: string,
): Promise<number> {
  const mb = await client.models.Mailbox.get({ id: mailboxId });
  fail(mb.errors);
  if (!mb.data || mb.data.owner !== owner) throw new Error('Mailbox not found');
  const rows = await allPages(
    () => client.models.Message.listMessageByMailboxId({ mailboxId }, PAGE),
    (nextToken) =>
      client.models.Message.listMessageByMailboxId({ mailboxId }, { ...PAGE, nextToken }),
  );
  const targets = nukeTargets(
    rows.map((r) => ({ id: r.id, receivedAt: r.receivedAt, archivedAt: r.archivedAt ?? null })),
    before,
  );
  const archivedAt = new Date().toISOString();
  for (const t of targets)
    fail((await client.models.Message.update({ id: t.id, archivedAt })).errors);
  return targets.length;
}
