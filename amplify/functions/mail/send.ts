/** Sending: one outgoing message, provider-neutral. */
import MailComposer from 'nodemailer/lib/mail-composer';
import { parseAddressList } from './address';
import type { MailFile } from './outgoing';

export interface Outgoing {
  from: { name: string; address: string };
  to: { name: string | null; address: string }[];
  cc: { name: string | null; address: string }[];
  /** Blind copies: delivered to, never named in the headers the others see. */
  bcc: { name: string | null; address: string }[];
  subject: string;
  /** Plain text. */
  body: string;
  /** The Message-ID this answers, when it is a reply. */
  inReplyTo: string | null;
  /** The thread so far: the quoted message's References plus its Message-ID. */
  references: string | null;
  /** The files going along. */
  attachments?: MailFile[];
}

/** What a provider must offer to send. */
export interface MailSender {
  send(msg: Outgoing, raw: Buffer): Promise<void>;
}

/** One address of the `local@domain.tld` shape, nothing more exotic. */
const ADDRESS = /^[^\s@<>",;:\\]+@[^\s@<>",;:\\]+\.[A-Za-z0-9-]{2,}$/;

/** Recipients from a typed "To" line: "a@b.com, Ann <ann@c.org>". At least
 * one (unless `optional`, for Cc), each a real-looking address (headers are
 * built from them). */
export function recipientsOf(to: string, optional = false): Outgoing['to'] {
  const list = parseAddressList(to);
  if (list.length === 0 && !optional) throw new Error('Add at least one recipient.');
  for (const a of list)
    if (!ADDRESS.test(a.address)) throw new Error(`That address does not look right: ${a.address}`);
  // The parser invents a name from a bare address; an outgoing header should not.
  return list.map((a) => ({
    address: a.address,
    name: a.name && a.name !== a.address.split('@')[0] ? a.name : null,
  }));
}

/** The RFC 5322 message, built by nodemailer so names and subjects are
 * encoded per RFC 2047 and nothing typed can become a header. The Bcc line is
 * left OUT unless asked for: SMTP takes blind copies from the envelope, and a
 * raw message carrying them would show every recipient the list. Gmail's API
 * is the exception — it delivers from the header and strips it (keepBcc). */
export function toMime(msg: Outgoing, date: Date = new Date(), keepBcc = false): Promise<Buffer> {
  const people = (list: Outgoing['to']) =>
    list.map((p) => ({ name: p.name ?? '', address: p.address }));
  const message = new MailComposer({
    from: msg.from,
    to: people(msg.to),
    cc: people(msg.cc),
    bcc: keepBcc ? people(msg.bcc) : undefined,
    subject: msg.subject,
    text: msg.body,
    attachments: msg.attachments,
    date,
    inReplyTo: msg.inReplyTo ?? undefined,
    references: msg.references ?? msg.inReplyTo ?? undefined,
  }).compile();
  // The composer drops Bcc from the headers it writes unless its node is told
  // to keep it (a MimeNode option, not a composer one).
  message.keepBcc = keepBcc;
  return message.build();
}

/** Gmail's `raw` field: base64url of the message. */
export const base64url = (buf: Buffer) =>
  buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const SMTP_FOR: Record<string, string> = {
  'imap.gmail.com': 'smtp.gmail.com',
  'outlook.office365.com': 'smtp.office365.com',
  'imap-mail.outlook.com': 'smtp-mail.outlook.com',
  'imap.mail.yahoo.com': 'smtp.mail.yahoo.com',
  'imap.mail.me.com': 'smtp.mail.me.com',
  'imap.fastmail.com': 'smtp.fastmail.com',
};

/** The SMTP host that pairs with an IMAP host: the known providers by name,
 * otherwise the usual imap. → smtp. swap. */
export const smtpHostFor = (imapHost: string) =>
  SMTP_FOR[imapHost.toLowerCase()] ?? imapHost.replace(/^imap\./i, 'smtp.');
