/** Whether another run has this mailbox right now. */

/** A run holds its mailbox for one schedule interval. Long enough that two runs
 * never overlap (a sync takes seconds), short enough that a mailbox left mid-run
 * by a crash or a transient provider fault is picked up on the very next tick
 * instead of sitting out several (seen live after a schema deploy). */
const BUSY_FOR_MS = 2 * 60_000;

/** A mailbox another run is syncing right now (connect's first pull, or a
 * previous tick still going). A stale "busy" (crash) clears after 5 minutes. */
export function isBusy(
  mb: { syncStatus?: string | null; updatedAt?: string | null },
  now = Date.now(),
): boolean {
  const busy = mb.syncStatus === 'CONNECTING' || mb.syncStatus === 'SYNCING';
  return busy && now - new Date(mb.updatedAt ?? 0).getTime() < BUSY_FOR_MS;
}
