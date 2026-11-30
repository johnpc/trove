/** The "nuke": archive every inbox row of one mailbox received before a cutoff. */
import { allPages, fail } from './data';

export interface NukeCandidate {
  id: string;
  receivedAt: string;
  archivedAt: string | null;
  kept: boolean | null;
}

/** Rows still in the inbox, not kept, that arrived strictly before the cutoff.
 * Kept mail is the user's explicit "don't archive"; a row already archived is
 * never touched, so the job is safe to run twice. */
export function nukeTargets<T extends NukeCandidate>(rows: T[], beforeIso: string): T[] {
  const cutoff = Date.parse(beforeIso);
  if (Number.isNaN(cutoff)) throw new Error(`Bad cutoff: ${beforeIso}`);
  return rows.filter((r) => !r.archivedAt && !r.kept && Date.parse(r.receivedAt) < cutoff);
}

type Reply<T> = Promise<{ data: T; errors?: readonly { message: string }[] }>;
type Page<T> = Promise<{
  data: T[];
  nextToken?: string | null;
  errors?: readonly { message: string }[];
}>;
type RawRow = { id: string; receivedAt: string; archivedAt?: string | null; kept?: boolean | null };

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
/** Updates in flight at once: well inside AppSync's rate, far faster than one by one. */
const CHUNK = 25;

/** Archive the caller's matching rows; returns their ids. Refuses a mailbox the
 * caller does not own (the owner stamp must match). */
export async function runNuke(
  client: NukeClient,
  owner: string,
  mailboxId: string,
  before: string,
): Promise<string[]> {
  const mb = await client.models.Mailbox.get({ id: mailboxId });
  fail(mb.errors);
  if (!mb.data || mb.data.owner !== owner) throw new Error('Mailbox not found');
  const rows = await allPages(
    () => client.models.Message.listMessageByMailboxId({ mailboxId }, PAGE),
    (nextToken) =>
      client.models.Message.listMessageByMailboxId({ mailboxId }, { ...PAGE, nextToken }),
  );
  const targets = nukeTargets(
    rows.map((r) => ({
      id: r.id,
      receivedAt: r.receivedAt,
      archivedAt: r.archivedAt ?? null,
      kept: r.kept ?? null,
    })),
    before,
  );
  return archiveInChunks(
    client,
    targets.map((t) => t.id),
    new Date().toISOString(),
  );
}

/** One archivedAt for the whole batch; CHUNK updates in flight at a time. A
 * failed update stops the job with the ids archived so far already written. */
async function archiveInChunks(client: NukeClient, ids: string[], archivedAt: string) {
  const done: string[] = [];
  for (let i = 0; i < ids.length; i += CHUNK) {
    const chunk = ids.slice(i, i + CHUNK);
    const replies = await Promise.all(
      chunk.map((id) => client.models.Message.update({ id, archivedAt })),
    );
    replies.forEach((r) => fail(r.errors));
    done.push(...chunk);
  }
  return done;
}
