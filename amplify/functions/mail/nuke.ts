/** The "nuke": archive everything in one mailbox's inbox received before a
 * cutoff — at the PROVIDER (every message there, not the few rows Trove has
 * pulled) and in Trove's own rows. Kept mail is never touched. */
import { fail } from './data';
import { keptAt, ownRows } from './nukeRows';
import type { NukeClient } from './nukeClient';
import type { MailProvider } from './types';

export type { NukeClient } from './nukeClient';

export interface NukeCandidate {
  id: string;
  externalId?: string | null;
  receivedAt: string;
  archivedAt: string | null;
  kept: boolean | null;
  /** Filed under a folder: out of the inbox, never the clean-up's business. */
  folder?: string | null;
}

/** Rows still in the inbox, not kept, that arrived strictly before the cutoff.
 * Kept mail is the user's explicit "don't archive"; a row already archived is
 * never touched, so the job is safe to run twice. */
export function nukeTargets<T extends NukeCandidate>(rows: T[], beforeIso: string): T[] {
  const cutoff = Date.parse(beforeIso);
  if (Number.isNaN(cutoff)) throw new Error(`Bad cutoff: ${beforeIso}`);
  return rows.filter(
    (r) => !r.archivedAt && !r.folder && !r.kept && Date.parse(r.receivedAt) < cutoff,
  );
}

/** Updates in flight at once: well inside AppSync's rate, far faster than one by one. */
const CHUNK = 25;

/** How many the clean-up would archive: the provider's count less Trove's kept
 * mail, or — for a mailbox with no provider (demo) — Trove's own rows. */
export async function countNuke(
  client: NukeClient,
  owner: string,
  mailboxId: string,
  before: string,
  provider: MailProvider | null,
): Promise<number> {
  const rows = await ownRows(client, owner, mailboxId);
  if (!provider) return nukeTargets(rows, before).length;
  const total = await provider.countBefore(before);
  return Math.max(0, total - keptAt(rows, before).size);
}

/** Archive at the provider (everything older, kept mail excepted), then mark
 * Trove's own matching rows archived — already mirrored, so the sync has
 * nothing to push. Returns the local ids (what Undo can bring back). */
export async function runNuke(
  client: NukeClient,
  owner: string,
  mailboxId: string,
  before: string,
  provider: MailProvider | null = null,
): Promise<string[]> {
  const rows = await ownRows(client, owner, mailboxId);
  if (provider) await provider.archiveBefore(before, keptAt(rows, before));
  return archiveInChunks(
    client,
    nukeTargets(rows, before).map((t) => t.id),
    new Date().toISOString(),
    !!provider,
  );
}

/** One archivedAt for the whole batch; CHUNK updates in flight at a time. A
 * failed update stops the job with the ids archived so far already written. */
async function archiveInChunks(
  client: NukeClient,
  ids: string[],
  archivedAt: string,
  mirrored: boolean,
) {
  const done: string[] = [];
  for (let i = 0; i < ids.length; i += CHUNK) {
    const chunk = ids.slice(i, i + CHUNK);
    const replies = await Promise.all(
      chunk.map((id) =>
        client.models.Message.update(
          mirrored ? { id, archivedAt, remoteArchived: true } : { id, archivedAt },
        ),
      ),
    );
    // Count what landed before complaining: an Undo must know every row it covers.
    replies.forEach((r, i) => !r.errors?.length && done.push(chunk[i]));
    replies.forEach((r) => fail(r.errors));
  }
  return done;
}
