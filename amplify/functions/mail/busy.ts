/** Whether another run has this mailbox right now. */

const BUSY_FOR_MS = 5 * 60_000;

/** A mailbox another run is syncing right now (connect's first pull, or a
 * previous tick still going). A stale "busy" (crash) clears after 5 minutes. */
export function isBusy(
  mb: { syncStatus?: string | null; updatedAt?: string | null },
  now = Date.now(),
): boolean {
  const busy = mb.syncStatus === 'CONNECTING' || mb.syncStatus === 'SYNCING';
  return busy && now - new Date(mb.updatedAt ?? 0).getTime() < BUSY_FOR_MS;
}
