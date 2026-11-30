/** Pure list helpers for the inbox. The per-message lifecycle itself lives in
 * `src/state/message.ts`; these only sort, filter, and label lists of it. */
import type { MessageRecord } from '../../lib/dataClient';
import { isSwept, messageStatus } from '../../state/message';

export type InboxMessage = MessageRecord;

/** What one swipe archives: every seen-and-unkept message. */
export const sweepTargets = (list: InboxMessage[], seen: ReadonlySet<string>): InboxMessage[] =>
  list.filter((m) => isSwept(m, seen.has(m.id)));

/** The trove: everything explicitly kept. */
export const keptOnly = (list: InboxMessage[]): InboxMessage[] =>
  list.filter((m) => messageStatus(m, false) === 'kept');

/** One mailbox's messages, or everything when no mailbox is chosen. */
export const inMailbox = (list: InboxMessage[], mailboxId: string | null): InboxMessage[] =>
  mailboxId ? list.filter((m) => m.mailboxId === mailboxId) : list;

/** Newest first. */
export const sortByReceived = (list: InboxMessage[]): InboxMessage[] =>
  [...list].sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));

export const withoutIds = (list: InboxMessage[], ids: Set<string>): InboxMessage[] =>
  list.filter((m) => !ids.has(m.id));

/** Toast copy after a sweep or single archive. */
export const archivedLabel = (count: number): string =>
  count === 1 ? 'Archived 1 email' : `Archived ${count} emails`;

/** Toast copy after Undo: the rows are back and unseen, so a sweep won't retake them. */
export const restoredLabel = (count: number): string =>
  count === 1 ? 'Restored 1 email' : `Restored ${count} emails`;

/** Label while the handle is being dragged: what letting go will do. */
export const releaseLabel = (count: number): string => `Release to archive ${count}`;

/** Label on the sweep handle's track. Touch users swipe; mouse users drag. */
export const sweepLabel = (count: number, verb: 'Swipe' | 'Drag' = 'Swipe'): string => {
  if (count === 0) return 'Nothing seen yet';
  return count === 1
    ? `${verb} to archive 1 seen email`
    : `${verb} to archive ${count} seen emails`;
};

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

/** Short, inbox-row-friendly timestamp: time of day for today, else "Nov 28". */
export function formatReceived(iso: string, now: Date = new Date()): string {
  const d = new Date(iso);
  if (sameDay(d, now))
    return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** Full timestamp for the reading view: "Today, 9:05 AM" or "Sat, Nov 29, 9:05 AM". */
export function formatFull(iso: string, now: Date = new Date()): string {
  const d = new Date(iso);
  const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  if (sameDay(d, now)) return `Today, ${time}`;
  const day = d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  return `${day}, ${time}`;
}

export const initialOf = (name: string): string => name.trim().charAt(0).toUpperCase() || '?';
