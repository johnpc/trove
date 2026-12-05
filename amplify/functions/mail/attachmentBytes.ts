import type { SecretRow } from './handlers';
import type { GoogleApp } from './gmailAuth';
import { json } from './gmailTypes';
import { fromProvider, imapParsed, type AttachmentPlace, type BytesDeps } from './providerFetch';

export type { AttachmentPlace, BytesDeps } from './providerFetch';

const GMAIL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages';

const fromBase64Url = (b64: string) =>
  Buffer.from(b64.replace(/-/g, '+').replace(/_/g, '/'), 'base64');

/** One attachment's bytes from the provider behind a mailbox's credentials:
 * Gmail keeps each file behind its own id; IMAP's is the parsed part at `part`. */
export function attachmentBytes(
  secret: SecretRow,
  google: GoogleApp,
  place: AttachmentPlace,
  part: string,
  deps: BytesDeps = {},
): Promise<Buffer> {
  return fromProvider(
    secret,
    google,
    {
      gmail: async (token, f) => {
        const res = await f(`${GMAIL}/${place.externalId}/attachments/${part}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        return fromBase64Url((await json<{ data?: string }>(res)).data ?? '');
      },
      imap: async (c) => {
        const found = (await imapParsed(c, place)).attachments[Number(part)];
        if (!found) throw new Error('That attachment is no longer there.');
        return found.content;
      },
    },
    deps,
  );
}
