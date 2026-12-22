/** Pure list helpers for the inbox. The per-message lifecycle itself lives in
 * `src/state/message.ts`; these only sort, filter, and label lists of it. */
import { shownSnippet } from '../../../amplify/functions/mail/plainText';
import type { MessageRecord } from '../../lib/dataClient';
import { isSwept } from '../../state/message';

export type InboxMessage = MessageRecord;

/** What one swipe archives: every seen-and-unkept message. */
export const sweepTargets = (list: InboxMessage[], seen: ReadonlySet<string>): InboxMessage[] =>
  list.filter((m) => isSwept(m, seen.has(m.id)));

/** Rows whose sender, address, subject or preview contain the words typed. */
export const matching = (list: InboxMessage[], query: string): InboxMessage[] => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return list;
  return list.filter((m) => {
    const hay =
      `${m.fromName} ${m.fromAddress} ${m.subject} ${shownSnippet(m.snippet)}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
};

/** The list plus what the server found: a hit the list already holds is the
 * list's own row (its live state), the rest join it, newest first. */
export const withHits = (list: InboxMessage[], hits: InboxMessage[]): InboxMessage[] => {
  if (hits.length === 0) return list;
  const have = new Set(list.map((m) => m.id));
  return sortByReceived([...list, ...hits.filter((h) => !have.has(h.id))]);
};

/** One mailbox's messages, or everything when no mailbox is chosen. */
export const inMailbox = (list: InboxMessage[], mailboxId: string | null): InboxMessage[] =>
  mailboxId ? list.filter((m) => m.mailboxId === mailboxId) : list;

/** Newest first. */
export const sortByReceived = (list: InboxMessage[]): InboxMessage[] =>
  [...list].sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));

export const withoutIds = (list: InboxMessage[], ids: Set<string>): InboxMessage[] =>
  list.filter((m) => !ids.has(m.id));

/** One noun for the thing in a row, everywhere the app speaks: a MESSAGE. The
 * toasts said "emails" while the foot of the same list said "messages". */
export const messages = (n: number): string => (n === 1 ? '1 message' : `${n} messages`);

/** Toast copy after a sweep or single archive. */
export const archivedLabel = (count: number): string => `Archived ${messages(count)}`;

/** Toast copy after Undo: the rows are back and unseen, so a sweep won't retake them. */
export const restoredLabel = (count: number): string => `Restored ${messages(count)}`;

/** Label while the handle is being dragged: what letting go will do. Short on
 * purpose — it rides beside the handle in whatever room is left of a 288px
 * track on an iPad, where "Let go: archive 7" ran out of room and ellipsized. */
export const releaseLabel = (count: number): string => `Archive ${count}`;

/** Label on the sweep handle's track; the same words on every input. */
export const sweepLabel = (count: number): string => {
  // Idle, this is a new reader's first look at the app's one idea: say that
  // there IS a sweep and what feeds it, not only that nothing has happened.
  if (count === 0) return 'Nothing seen to sweep yet';
  return `Slide to archive ${count} seen`;
};

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

const DAY = 24 * 60 * 60 * 1000;

/** Short, inbox-row-friendly timestamp, Mail's: time of day for today,
 * "Yesterday", the weekday within the week, else "Nov 28". */
export function formatReceived(iso: string, now: Date = new Date()): string {
  const d = new Date(iso);
  if (sameDay(d, now))
    return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const daysAgo = Math.ceil((startOfToday - d.getTime()) / DAY);
  if (daysAgo === 1) return 'Yesterday';
  if (daysAgo > 1 && daysAgo < 7) return d.toLocaleDateString(undefined, { weekday: 'long' });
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
