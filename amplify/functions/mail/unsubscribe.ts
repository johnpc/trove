import { ownedMailbox } from './ownedMailbox';
import { toMime, type MailSender } from './send';

/** What a List-Unsubscribe header offers. */
export interface ListUnsubscribe {
  mailto: { address: string; subject: string } | null;
  https: string | null;
  /** RFC 8058: the https URL takes a POST with `List-Unsubscribe=One-Click`. */
  oneClick: boolean;
}

/** "<mailto:leave@list.example?subject=unsubscribe>, <https://list.example/u/abc>" */
export function parseListUnsubscribe(header: string | null, post: string | null): ListUnsubscribe {
  const out: ListUnsubscribe = { mailto: null, https: null, oneClick: false };
  for (const m of (header ?? '').matchAll(/<([^>]+)>/g)) {
    const target = m[1].trim();
    if (/^mailto:/i.test(target) && !out.mailto) {
      const [address, query = ''] = target.slice(7).split('?');
      const subject = new URLSearchParams(query).get('subject') ?? 'Unsubscribe';
      out.mailto = { address: decodeURIComponent(address), subject };
    } else if (/^https:/i.test(target) && !out.https) out.https = target;
  }
  out.oneClick = !!out.https && /List-Unsubscribe=One-Click/i.test(post ?? '');
  return out;
}

type Reply<T> = Promise<{ data: T; errors?: readonly { message: string }[] }>;
export interface UnsubscribeClient {
  models: {
    Message: {
      get(key: { id: string }): Reply<{
        id: string;
        mailboxId: string;
        unsubscribe?: string | null;
        unsubscribePost?: string | null;
      } | null>;
    };
    Mailbox: {
      listMailboxByOwner(
        key: { owner: string },
        opts: { limit: number; nextToken?: string },
      ): Reply<{ id: string; displayName: string; address: string }[]>;
    };
  };
}
export interface UnsubscribeDeps {
  post(url: string): Promise<void>;
  sender(mailboxId: string): Promise<MailSender>;
}

/** Mail's order: a one-click POST (silent), else an unsubscribe email sent from
 * the mailbox (silent), else the list's page for the person to open. Returns
 * the URL to open, or "" when it was done here. */
export async function unsubscribeFrom(
  client: UnsubscribeClient,
  owner: string,
  messageId: string,
  deps: UnsubscribeDeps,
): Promise<string> {
  const m = (await client.models.Message.get({ id: messageId })).data;
  if (!m) throw new Error('Message not found');
  const mailbox = await ownedMailbox(client, owner, m.mailboxId);
  if (!mailbox) throw new Error('Message not found');
  const list = parseListUnsubscribe(m.unsubscribe ?? null, m.unsubscribePost ?? null);
  if (list.oneClick && list.https) {
    await deps.post(list.https);
    return '';
  }
  if (list.mailto) {
    const msg = {
      from: { name: mailbox.displayName, address: mailbox.address },
      to: [{ name: null, address: list.mailto.address }],
      cc: [],
      bcc: [],
      subject: list.mailto.subject,
      body: 'Unsubscribe',
      inReplyTo: null,
      references: null,
    };
    await (await deps.sender(mailbox.id)).send(msg, await toMime(msg));
    return '';
  }
  if (list.https) return list.https;
  throw new Error('This message has no unsubscribe link.');
}

/** The one-click POST, as RFC 8058 spells it; ten seconds is plenty. */
export async function oneClickPost(url: string): Promise<void> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'List-Unsubscribe=One-Click',
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`The list answered ${res.status}.`);
}
