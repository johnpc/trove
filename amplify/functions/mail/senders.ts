import { createTransport } from 'nodemailer';
import { json } from './gmailTypes';
import type { SecretRow } from './handlers';
import { refreshAccessToken, type GoogleApp } from './gmailAuth';
import { base64url, smtpHostFor, toRfc822, type MailSender } from './send';

const GMAIL_SEND = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';

/** Gmail: POST the raw message. Needs the gmail.send scope — a mailbox
 * connected before that scope was asked for gets a 403 here. */
function gmailSender(accessToken: string, fetchImpl: typeof fetch = fetch): MailSender {
  return {
    async send(msg) {
      const res = await fetchImpl(GMAIL_SEND, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw: base64url(toRfc822(msg)) }),
      });
      if (res.status === 403)
        throw new Error('Gmail needs permission to send. Reconnect this mailbox.');
      await json(res);
    },
  };
}

/** IMAP accounts send over SMTP (STARTTLS on 587) with the same app password. */
function smtpSender(acct: { host: string; username: string; password: string }): MailSender {
  const transport = createTransport({
    host: smtpHostFor(acct.host),
    port: 587,
    secure: false,
    requireTLS: true,
    auth: { user: acct.username, pass: acct.password },
  });
  return {
    async send(msg) {
      await transport.sendMail({
        from: msg.from,
        to: msg.to.map((p) => ({ name: p.name ?? '', address: p.address })),
        subject: msg.subject,
        text: msg.body,
        inReplyTo: msg.inReplyTo ?? undefined,
        references: msg.inReplyTo ?? undefined,
      });
    },
  };
}

/** The sender for a mailbox's stored credentials. Demo mailboxes have no
 * provider: sending is accepted and goes nowhere. */
export async function senderFor(
  secret: SecretRow | null,
  google: GoogleApp,
  deps: { refresh?: typeof refreshAccessToken; fetchImpl?: typeof fetch } = {},
): Promise<MailSender> {
  if (!secret) return { send: async () => undefined };
  if (secret.provider === 'GMAIL' && secret.refreshToken) {
    const token = await (deps.refresh ?? refreshAccessToken)(google, secret.refreshToken);
    return gmailSender(token, deps.fetchImpl ?? fetch);
  }
  if (secret.provider === 'IMAP' && secret.imapHost && secret.imapUser && secret.imapPassword)
    return smtpSender({
      host: secret.imapHost,
      username: secret.imapUser,
      password: secret.imapPassword,
    });
  throw new Error(`mailbox ${secret.mailboxId}: incomplete credentials`);
}
