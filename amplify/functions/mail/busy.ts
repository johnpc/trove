/** Whether a mailbox should sit this run out: another run has it, or its last
 * run failed moments ago. */

/** A run holds its mailbox for this long. Longer than a sync takes (seconds),
 * shorter than the schedule interval, so two runs never overlap and a mailbox
 * left mid-run by a crash or a transient provider fault is picked up on the
 * very next tick instead of sitting out several (seen live after a schema
 * deploy). */
const BUSY_FOR_MS = 2 * 60_000;

/** A mailbox whose last run failed waits this long before another try. An
 * expired token or a dead IMAP host fails the same way every tick, and each
 * try costs a provider round-trip and a handful of table reads for nothing.
 * Under a tick, not more: a blip that is nobody's fault (the first run after a
 * deploy, while AppSync was still taking the new schema, marked every healthy
 * mailbox failed) should cost minutes, not half an hour of silence.
 * Reconnecting puts the status back, so a fix is picked up at once, and so
 * does a pull-to-refresh. */
const RETRY_FAILED_AFTER_MS = 10 * 60_000;

interface SyncState {
  syncStatus?: string | null;
  updatedAt?: string | null;
}

const ageOf = (mb: SyncState, now: number) => now - new Date(mb.updatedAt ?? 0).getTime();

/** A mailbox another run is syncing right now (connect's first pull, or a
 * previous tick still going). A stale "busy" (crash) clears after BUSY_FOR_MS. */
function isBusy(mb: SyncState, now: number): boolean {
  const busy = mb.syncStatus === 'CONNECTING' || mb.syncStatus === 'SYNCING';
  return busy && ageOf(mb, now) < BUSY_FOR_MS;
}

/** Why this run leaves the mailbox alone, or null to sync it. */
export function skipReason(mb: SyncState, now = Date.now()): 'busy' | 'failing' | null {
  if (isBusy(mb, now)) return 'busy';
  if (mb.syncStatus === 'ERROR' && ageOf(mb, now) < RETRY_FAILED_AFTER_MS) return 'failing';
  return null;
}
