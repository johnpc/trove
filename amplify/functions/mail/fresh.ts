/** Mail that just arrived in a sync pass, as the notifier needs it. */
export interface FreshMail {
  id: string;
  owner: string;
  fromName: string;
  subject: string;
  /** Kept at ingest: the sender is someone this person has written to. */
  kept: boolean;
  read: boolean;
  receivedAt: string;
}

/** Older than this and it is not news: a sync that catches up after an outage,
 * or a provider handing over a backlog, must not buzz the phone for all of it. */
export const NEWS_WINDOW_MS = 30 * 60_000;

/** What is worth telling someone about: unread, and recent. A mailbox's FIRST
 * pull (no cursor yet) is an import, not news, and is never passed in. */
export function worthTelling(fresh: readonly FreshMail[], now: Date): FreshMail[] {
  return fresh.filter((m) => !m.read && now.getTime() - Date.parse(m.receivedAt) < NEWS_WINDOW_MS);
}

/** Fresh mail grouped by the person it belongs to. */
export function byOwner(fresh: readonly FreshMail[]): Map<string, FreshMail[]> {
  const out = new Map<string, FreshMail[]>();
  for (const m of fresh) out.set(m.owner, [...(out.get(m.owner) ?? []), m]);
  return out;
}
