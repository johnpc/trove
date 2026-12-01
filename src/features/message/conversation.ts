import type { InboxMessage } from '../inbox/triage';

/** A message's conversation: Gmail's thread when it has one, else the root of
 * its References chain (the first id), else its own Message-ID. Null when the
 * row knows none of those — mail from before the sync kept them. */
export function conversationKey(m: InboxMessage): string | null {
  if (m.threadId) return `t:${m.threadId}`;
  const root = m.references?.trim().match(/<[^>]+>/)?.[0];
  if (root) return `r:${root}`;
  return m.messageId ? `r:${m.messageId}` : null;
}

/** "Re: Re: Fwd: x" and "x" are one subject. */
export const sameSubject = (a: string, b: string) => norm(a) === norm(b);
const norm = (s: string) =>
  s
    .replace(/^(\s*(re|fwd?|aw|wg)\s*:\s*)+/i, '')
    .trim()
    .toLowerCase();

/** Every address a message names: who sent it and who received it. */
export function peopleOn(m: InboxMessage): Set<string> {
  const line = `${m.fromAddress}, ${m.to ?? ''}, ${m.cc ?? ''}`;
  return new Set([...line.matchAll(/[^\s<>,"]+@[^\s<>,"]+/g)].map((x) => x[0].toLowerCase()));
}

/** Whether two messages belong together: the same conversation key, or — for
 * mail whose headers do not say — the same subject with someone in common,
 * which is how Mail threads when References are missing. */
export function related(a: InboxMessage, b: InboxMessage): boolean {
  if (a.id === b.id) return false;
  const ka = conversationKey(a);
  const kb = conversationKey(b);
  if (ka && kb && ka === kb) return true;
  if (a.messageId && b.references?.includes(a.messageId)) return true;
  if (b.messageId && a.references?.includes(b.messageId)) return true;
  if (!sameSubject(a.subject, b.subject)) return false;
  const pa = peopleOn(a);
  return [...peopleOn(b)].some((p) => pa.has(p));
}

/** The other messages of a conversation, oldest first, each once. */
export function conversationOf(m: InboxMessage, pool: readonly InboxMessage[]): InboxMessage[] {
  const seen = new Set<string>();
  return pool
    .filter((o) => !seen.has(o.id) && seen.add(o.id) && related(m, o))
    .sort((a, b) => a.receivedAt.localeCompare(b.receivedAt));
}
