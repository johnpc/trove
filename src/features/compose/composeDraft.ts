import type { InboxMessage } from '../inbox/triage';
import { formatFull } from '../inbox/triage';

export type ComposeKind = 'new' | 'reply' | 'forward';

export interface Draft {
  kind: ComposeKind;
  mailboxId: string;
  to: string;
  subject: string;
  body: string;
  /** The provider id of the message being answered, for threading. */
  inReplyTo: string | null;
}

const PREFIX: Record<ComposeKind, string> = { new: '', reply: 'Re: ', forward: 'Fwd: ' };

/** "Re: x" stays "Re: x"; "x" becomes "Re: x". */
export function prefixed(kind: ComposeKind, subject: string): string {
  const p = PREFIX[kind];
  return !p || subject.toLowerCase().startsWith(p.toLowerCase()) ? subject : `${p}${subject}`;
}

/** The quoted original under a reply or forward, mail-client style. */
export function quoteOf(m: InboxMessage): string {
  const lines = m.body.split('\n').map((l) => `> ${l}`);
  return `\n\nOn ${formatFull(m.receivedAt)}, ${m.fromName} <${m.fromAddress}> wrote:\n${lines.join('\n')}`;
}

/** Where Reply / Forward lead: the compose screen, told what to quote. */
export const composeHref = (kind: 'reply' | 'forward', m: InboxMessage) =>
  `/compose?mode=${kind}&quote=${encodeURIComponent(m.id)}`;

/** The starting draft for the compose screen's URL. A quoted message that is
 * not in the cache yields a plain new message rather than an error. */
export function draftFor(
  search: string,
  quoted: InboxMessage | undefined,
  defaultMailboxId: string,
): Draft {
  const q = new URLSearchParams(search);
  const mode = q.get('mode');
  const kind: ComposeKind = quoted && (mode === 'reply' || mode === 'forward') ? mode : 'new';
  const base: Draft = {
    kind,
    mailboxId: q.get('mailbox') ?? quoted?.mailboxId ?? defaultMailboxId,
    to: q.get('to') ?? '',
    subject: q.get('subject') ?? '',
    body: '',
    inReplyTo: null,
  };
  if (!quoted || kind === 'new') return base;
  return {
    ...base,
    to: kind === 'reply' ? quoted.fromAddress : '',
    subject: prefixed(kind, quoted.subject),
    body: quoteOf(quoted),
    inReplyTo: kind === 'reply' ? (quoted.externalId ?? null) : null,
  };
}

/** Why the draft cannot be sent yet, in the user's words; null when it can. */
export function draftProblem(d: Draft): string | null {
  if (!d.mailboxId) return 'Choose a mailbox to send from.';
  if (!/@/.test(d.to)) return 'Add at least one recipient.';
  if (!d.subject.trim() && !d.body.trim()) return 'Write a subject or a message.';
  return null;
}

export const TITLE: Record<ComposeKind, string> = {
  new: 'New message',
  reply: 'Reply',
  forward: 'Forward',
};
