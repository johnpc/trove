import type { SecretRow } from './handlers';
import type { GoogleApp } from './gmailAuth';
import { htmlOf } from './gmailMessage';
import { json, type GmailMessage } from './gmailTypes';
import { fromProvider, imapParsed, type AttachmentPlace, type BytesDeps } from './providerFetch';

const GMAIL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages';

/** A message's HTML part, read again from the provider: the body row could
 * not hold it (see storedHtml.ts AT_PROVIDER). */
export function providerHtml(
  secret: SecretRow,
  google: GoogleApp,
  place: AttachmentPlace,
  deps: BytesDeps = {},
): Promise<string> {
  return fromProvider(
    secret,
    google,
    {
      gmail: async (token, f) => {
        const res = await f(`${GMAIL}/${place.externalId}?format=full`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        return htmlOf((await json<GmailMessage>(res)).payload) ?? '';
      },
      imap: async (c) => {
        const html = (await imapParsed(c, place)).html;
        return typeof html === 'string' ? html : '';
      },
    },
    deps,
  );
}
