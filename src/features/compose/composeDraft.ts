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
}

/** One address of the `local@domain.tld` shape; the server checks the same. */
const ADDRESS = /^[^\s@<>",;:\\]+@[^\s@<>",;:\\]+\.[A-Za-z0-9-]{2,}$/;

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
  };
  if (!quoted || kind === 'new') return base;
  const reply = kind === 'reply';
  return {
    ...base,
    to: reply ? quoted.fromAddress : '',
    subject: prefixed(kind, quoted.subject),
    body: quoteOf(quoted),
    inReplyTo: reply ? (quoted.messageId ?? null) : null,
    threadId: reply ? (quoted.threadId ?? null) : null,
  };
}

/** Why the draft cannot be sent yet, in the user's words; null when it can. */
export function draftProblem(d: Draft): string | null {
  if (!d.mailboxId) return 'Choose a mailbox to send from.';
  const addresses = d.to
    .split(',')
    .map((p) => (p.match(/<([^>]+)>/)?.[1] ?? p).trim())
    .filter(Boolean);
  if (addresses.length === 0) return 'Add at least one recipient.';
  const bad = addresses.find((a) => !ADDRESS.test(a));
  if (bad) return `That address does not look right: ${bad}`;
  if (!d.subject.trim() && !d.body.trim()) return 'Write a subject or a message.';
  return null;
}

export const TITLE: Record<ComposeKind, string> = {
  new: 'New message',
  reply: 'Reply',
  forward: 'Forward',
};
