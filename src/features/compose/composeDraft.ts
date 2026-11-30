import type { InboxMessage } from '../inbox/triage';

export type ComposeKind = 'new' | 'reply' | 'forward';

export interface Draft {
  kind: ComposeKind;
  mailboxId: string;
  to: string;
  subject: string;
  body: string;
  /** The Message-ID being answered and, for Gmail, the thread to join. */
  inReplyTo: string | null;
  threadId: string | null;
  /** The quoted message's chain plus its own id, so the reply threads. */
  references: string | null;
}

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

const PREFIX: Record<ComposeKind, string> = { new: '', reply: 'Re: ', forward: 'Fwd: ' };

/** "Re: x" stays "Re: x"; "x" becomes "Re: x". */
export function prefixed(kind: ComposeKind, subject: string): string {
  const p = PREFIX[kind];
  return !p || subject.toLowerCase().startsWith(p.toLowerCase()) ? subject : `${p}${subject}`;
}

/** The quoted original under a reply or forward, mail-client style. */
export function quoteOf(m: InboxMessage): string {
  const lines = m.body.split('\n').map((l) => `> ${l}`);
  return `\n\nOn ${quoteDate(m.receivedAt)}, ${m.fromName} <${m.fromAddress}> wrote:\n${lines.join('\n')}`;
}

/** The References for a reply: everything the original carried, then its own
 * Message-ID. A reply to a reply keeps the whole thread legible. */
const chainOf = (m: InboxMessage) =>
  [m.references, m.messageId].filter(Boolean).join(' ').trim() || null;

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
    threadId: null,
    references: null,
  };
  if (!quoted || kind === 'new') return base;
  return { ...base, ...quoting(kind, quoted) };
}

/** What a reply or forward fills in from the message it answers. A forward
 * leaves To empty and threads nothing: it starts a new conversation. */
function quoting(kind: ComposeKind, quoted: InboxMessage): Partial<Draft> {
  const subject = prefixed(kind, quoted.subject);
  const body = quoteOf(quoted);
  if (kind === 'forward') return { to: '', subject, body };
  return {
    to: quoted.fromAddress,
    subject,
    body,
    inReplyTo: quoted.messageId ?? null,
    threadId: quoted.threadId ?? null,
    references: chainOf(quoted),
  };
}

export const TITLE: Record<ComposeKind, string> = {
  new: 'New message',
  reply: 'Reply',
  forward: 'Forward',
};
