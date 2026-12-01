import { RECONNECT } from './reconnect';
import { base64url, toMime, type MailSender } from './send';

const GMAIL_SEND = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';

/** Gmail: POST the raw message into the thread. 403 = the mailbox was
 * connected before Trove asked for the send scope; 401 = the grant is gone. */
export function gmailSender(
  accessToken: string,
  threadId: string | null,
  fetchImpl: typeof fetch,
): MailSender {
  return {
    async send(msg, raw) {
      // Gmail delivers blind copies FROM the Bcc header (and strips it); the
      // raw it is handed has none, so one with it is built here when needed.
      const bytes = msg.bcc.length ? await toMime(msg, new Date(), true) : raw;
      const res = await fetchImpl(GMAIL_SEND, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw: base64url(bytes), ...(threadId ? { threadId } : {}) }),
      });
      if (res.status === 401 || res.status === 403) throw new Error(RECONNECT);
      if (!res.ok) throw new Error('Gmail rejected this message.');
    },
  };
}
