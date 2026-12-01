/** The line at the end of a list, Mail's: when the mail last arrived, and how
 * much of it there is. */

/** The newest sync across the mailboxes in view, or null if none has run. */
export const lastSyncOf = (mailboxes: readonly { lastSyncedAt?: string | null }[]) =>
  mailboxes
    .map((m) => m.lastSyncedAt)
    .filter((t): t is string => !!t)
    .sort()
    .at(-1) ?? null;

/** "Updated just now" under a minute, then "Updated 4 minutes ago", then the
 * time of day, then the date — the words Mail uses, at the same thresholds. */
export function syncedLabel(iso: string | null, now: Date = new Date()): string {
  // A mailbox whose first sync has not finished has nothing to report; saying
  // "Not updated yet" under a list full of mail read as a failure.
  if (!iso) return '';
  const ms = now.getTime() - new Date(iso).getTime();
  const mins = Math.floor(ms / 60_000);
  if (mins < 1) return 'Updated just now';
  if (mins < 60) return `Updated ${mins} minute${mins === 1 ? '' : 's'} ago`;
  const d = new Date(iso);
  const sameDay = d.toDateString() === now.toDateString();
  const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  if (sameDay) return `Updated at ${time}`;
  return `Updated ${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
}

/** "14 messages", "1 message", or nothing at all for an empty list (the empty
 * state says that in its own words). */
export const countLabel = (n: number): string =>
  n === 0 ? '' : `${n} message${n === 1 ? '' : 's'}`;

/** The whole line: the count and the sync, or just one of them. */
export const statusLine = (count: number, iso: string | null, now?: Date): string =>
  [countLabel(count), syncedLabel(iso, now)].filter(Boolean).join(' · ');
