import type { InboxMessage } from '../inbox/triage';
import { othersOn } from './addressLine';

export { othersOn } from './addressLine';
import { chainOf, prefixed, quoteOf } from './quote';

export { prefixed, quoteOf } from './quote';

export type ComposeKind = 'new' | 'reply' | 'replyAll' | 'forward';

export interface Draft {
  kind: ComposeKind;
  mailboxId: string;
  to: string;
  cc: string;
  bcc: string;
  /** The files to send along, as JSON text (outgoingFiles.ts). */
  attachments: string;
  subject: string;
  body: string;
  /** The Message-ID being answered and, for Gmail, the thread to join. */
  inReplyTo: string | null;
  threadId: string | null;
  /** The quoted message's chain plus its own id, so the reply threads. */
  references: string | null;
}

/** Where Reply / Reply all / Forward lead: the compose screen, told what to quote. */
export const composeHref = (kind: Exclude<ComposeKind, 'new'>, m: InboxMessage) =>
  `/compose?mode=${kind}&quote=${encodeURIComponent(m.id)}`;

const isQuotingKind = (mode: string | null): mode is Exclude<ComposeKind, 'new'> =>
  mode === 'reply' || mode === 'replyAll' || mode === 'forward';

/** The starting draft for the compose screen's URL. A quoted message that is
 * not in the cache yields a plain new message rather than an error. */
export function draftFor(
  search: string,
  quoted: InboxMessage | undefined,
  defaultMailboxId: string,
  /** Every address we own: never a reply-all recipient. */
  selves: readonly string[] = [],
): Draft {
  const q = new URLSearchParams(search);
  const mode = q.get('mode');
  const kind: ComposeKind = quoted && isQuotingKind(mode) ? mode : 'new';
  const base: Draft = {
    kind,
    mailboxId: q.get('mailbox') ?? quoted?.mailboxId ?? defaultMailboxId,
    to: q.get('to') ?? '',
    cc: '',
    bcc: '',
    attachments: '',
    subject: q.get('subject') ?? '',
    body: '',
    inReplyTo: null,
    threadId: null,
    references: null,
  };
  if (!quoted || kind === 'new') return base;
  return { ...base, ...quoting(kind, quoted, selves) };
}

/** What a reply or forward fills in from the message it answers. A forward
 * leaves To empty and threads nothing: it starts a new conversation; a
 * reply-all keeps everyone else who was on the thread in Cc. */
function quoting(
  kind: ComposeKind,
  quoted: InboxMessage,
  selves: readonly string[],
): Partial<Draft> {
  const subject = prefixed(kind, quoted.subject);
  const body = quoteOf(quoted);
  if (kind === 'forward') return { to: '', subject, body };
  return {
    to: quoted.fromAddress,
    cc: kind === 'replyAll' ? othersOn(quoted, selves).join(', ') : '',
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
  replyAll: 'Reply all',
  forward: 'Forward',
};
