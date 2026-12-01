/** Subject prefixes and the quoted original for replies and forwards. */
import type { InboxMessage } from '../inbox/triage';
import type { ComposeKind } from './composeDraft';

/** "Nov 29, 2026, 9:05 AM" — a quote header must carry the year. */
const quoteDate = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

const PREFIX: Record<ComposeKind, string> = {
  new: '',
  reply: 'Re: ',
  replyAll: 'Re: ',
  forward: 'Fwd: ',
};

/** "Re: x" stays "Re: x"; "x" becomes "Re: x". */
export function prefixed(kind: ComposeKind, subject: string): string {
  const p = PREFIX[kind];
  return !p || subject.toLowerCase().startsWith(p.toLowerCase()) ? subject : `${p}${subject}`;
}

/** The quoted original under a reply or forward, mail-client style. */
export function quoteOf(m: InboxMessage): string {
  const lines = (m.body ?? '').split('\n').map((l) => `> ${l}`);
  return `\n\nOn ${quoteDate(m.receivedAt)}, ${m.fromName} <${m.fromAddress}> wrote:\n${lines.join('\n')}`;
}

/** The References for a reply: everything the original carried, then its own
 * Message-ID. A reply to a reply keeps the whole thread legible. */
export const chainOf = (m: InboxMessage) =>
  [m.references, m.messageId].filter(Boolean).join(' ').trim() || null;
