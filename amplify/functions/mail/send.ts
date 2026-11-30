/** Sending: one outgoing message, provider-neutral. */
import { parseAddressList } from './address';

export interface Outgoing {
  from: { name: string; address: string };
  to: { name: string | null; address: string }[];
  subject: string;
  /** Plain text. */
  body: string;
  /** The Message-ID this answers, when it is a reply. */
  inReplyTo: string | null;
}

/** What a provider must offer to send. */
export interface MailSender {
  send(msg: Outgoing): Promise<void>;
}

/** Recipients from a typed "To" line: "a@b.com, Ann <ann@c.org>". At least one. */
export function recipientsOf(to: string): Outgoing['to'] {
  const list = parseAddressList(to);
  if (list.length === 0) throw new Error('Add at least one recipient.');
  // The parser invents a name from a bare address; an outgoing header should not.
  return list.map((a) => ({
    address: a.address,
    name: a.name && a.name !== a.address.split('@')[0] ? a.name : null,
  }));
}

const q = (s: string) => s.replace(/[\r\n]+/g, ' ').trim();
const addr = (p: { name: string | null; address: string }) =>
  p.name ? `${q(p.name)} <${p.address}>` : p.address;

/** The RFC 5322 text of the message, for providers that take raw mail (Gmail). */
export function toRfc822(msg: Outgoing, date: Date = new Date()): string {
  const headers = [
    `From: ${addr(msg.from)}`,
    `To: ${msg.to.map(addr).join(', ')}`,
    `Subject: ${q(msg.subject)}`,
    `Date: ${date.toUTCString()}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
  ];
  if (msg.inReplyTo) headers.push(`In-Reply-To: ${msg.inReplyTo}`, `References: ${msg.inReplyTo}`);
  return `${headers.join('\r\n')}\r\n\r\n${msg.body.replace(/\r?\n/g, '\r\n')}`;
}

/** Gmail's `raw` field: base64url of the message. */
export const base64url = (s: string) =>
  Buffer.from(s, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

/** The SMTP host that pairs with an IMAP host, for the providers we preset
 * (imap.mail.me.com → smtp.mail.me.com, imap.fastmail.com → smtp.fastmail.com);
 * anything else is assumed to follow the same convention. */
export const smtpHostFor = (imapHost: string) => imapHost.replace(/^imap\./i, 'smtp.');
