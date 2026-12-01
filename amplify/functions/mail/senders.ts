import { createTransport } from 'nodemailer';
import { gmailSender } from './gmailSender';
import type { SecretRow } from './handlers';
import { refreshAccessToken, type GoogleApp } from './gmailAuth';
import { firstExisting, SENT_FOLDERS } from './imap';
import { openImap, withSession, type ImapSession } from './imapSession';
import { smtpHostFor, type MailSender } from './send';
import { RECONNECT } from './reconnect';

/** IMAP accounts send over SMTP (STARTTLS on 587) with the same app password,
 * then file the same bytes in the Sent folder, which SMTP alone never does. */
function smtpSender(
  acct: { host: string; port: number; username: string; password: string },
  open: () => ImapSession = () => openImap(acct),
): MailSender {
  const transport = createTransport({
    host: smtpHostFor(acct.host),
    port: 587,
    secure: false,
    requireTLS: true,
    auth: { user: acct.username, pass: acct.password },
  });
  return {
    async send(msg, raw) {
      // A raw message carries no parsed headers, so nodemailer would find no
      // recipients and refuse with EENVELOPE; hand it the envelope explicitly.
      await transport.sendMail({
        raw,
        envelope: {
          from: msg.from.address,
          to: [...msg.to, ...msg.cc, ...msg.bcc].map((t) => t.address),
        },
      });
      await withSession(open, async (c) => {
        const sent = await firstExisting(c, SENT_FOLDERS);
        if (sent) await c.append(sent, raw, ['\\Seen']);
      });
    },
  };
}

export interface SenderDeps {
  refresh?: typeof refreshAccessToken;
  fetchImpl?: typeof fetch;
  openImap?: (acct: {
    host: string;
    port: number;
    username: string;
    password: string;
  }) => ImapSession;
}

/** The sender for a mailbox's stored credentials. Demo mailboxes have no
 * provider: sending is accepted and goes nowhere. */
export async function senderFor(
  secret: SecretRow | null,
  google: GoogleApp,
  threadId: string | null = null,
  deps: SenderDeps = {},
): Promise<MailSender> {
  if (!secret) return { send: async () => undefined };
  if (secret.provider === 'GMAIL' && secret.refreshToken) {
    const token = await (deps.refresh ?? refreshAccessToken)(google, secret.refreshToken).catch(
      () => {
        throw new Error(RECONNECT);
      },
    );
    return gmailSender(token, threadId, deps.fetchImpl ?? fetch);
  }
  if (secret.provider === 'IMAP' && secret.imapHost && secret.imapUser && secret.imapPassword) {
    const acct = {
      host: secret.imapHost,
      port: secret.imapPort ?? 993,
      username: secret.imapUser,
      password: secret.imapPassword,
    };
    return smtpSender(acct, deps.openImap ? () => deps.openImap!(acct) : undefined);
  }
  throw new Error(`mailbox ${secret.mailboxId}: incomplete credentials`);
}
