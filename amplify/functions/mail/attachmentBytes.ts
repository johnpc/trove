import { simpleParser } from 'mailparser';
import type { SecretRow } from './handlers';
import { refreshAccessToken, type GoogleApp } from './gmailAuth';
import { json } from './gmailTypes';
import { firstExisting } from './imap';
import { ARCHIVE_FOLDERS } from './imapFolders';
import { openImap, withSession, type ImapSession } from './imapSession';

const GMAIL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages';

/** What the fetch needs to know about the message: the provider's id and
 * where the provider has it (IMAP must open that folder). */
export interface AttachmentPlace {
  externalId: string;
  remoteArchived: boolean;
  remoteFolder: string | null;
}

export interface BytesDeps {
  refresh?: typeof refreshAccessToken;
  fetchImpl?: typeof fetch;
  openImap?: (acct: {
    host: string;
    port: number;
    username: string;
    password: string;
  }) => ImapSession;
}

const fromBase64Url = (b64: string) =>
  Buffer.from(b64.replace(/-/g, '+').replace(/_/g, '/'), 'base64');

/** Gmail keeps each file behind its own id. */
async function gmailBytes(token: string, place: AttachmentPlace, part: string, f: typeof fetch) {
  const res = await f(`${GMAIL}/${place.externalId}/attachments/${part}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = await json<{ data?: string }>(res);
  return fromBase64Url(body.data ?? '');
}

/** IMAP has no part fetch worth the name: the message is read again where the
 * provider holds it and parsed, and the attachment is the one at `part`. */
async function imapBytes(c: ImapSession, place: AttachmentPlace, part: string) {
  const folder = place.remoteArchived
    ? ((await firstExisting(c, ARCHIVE_FOLDERS)) ?? 'INBOX')
    : (place.remoteFolder ?? 'INBOX');
  await c.mailboxOpen(folder);
  const uid = place.externalId.startsWith('uid:')
    ? Number(place.externalId.slice(4))
    : (((await c.search({ header: { 'message-id': place.externalId } }, { uid: true })) || [])[0] ??
      null);
  if (!uid) throw new Error('This message is no longer at the provider.');
  const [fetched] = await c.fetchAll([uid], { uid: true, source: true }, { uid: true });
  if (!fetched?.source) throw new Error('This message is no longer at the provider.');
  const mail = await simpleParser(fetched.source);
  const found = mail.attachments[Number(part)];
  if (!found) throw new Error('That attachment is no longer there.');
  return found.content;
}

/** One attachment's bytes from the provider behind a mailbox's credentials. */
export async function attachmentBytes(
  secret: SecretRow,
  google: GoogleApp,
  place: AttachmentPlace,
  part: string,
  deps: BytesDeps = {},
): Promise<Buffer> {
  if (secret.provider === 'GMAIL' && secret.refreshToken) {
    const token = await (deps.refresh ?? refreshAccessToken)(google, secret.refreshToken);
    return gmailBytes(token, place, part, deps.fetchImpl ?? fetch);
  }
  if (secret.provider === 'IMAP' && secret.imapHost && secret.imapUser && secret.imapPassword) {
    const acct = {
      host: secret.imapHost,
      port: secret.imapPort ?? 993,
      username: secret.imapUser,
      password: secret.imapPassword,
    };
    const open = deps.openImap ? () => deps.openImap!(acct) : () => openImap(acct);
    return withSession(open, (c) => imapBytes(c, place, part));
  }
  throw new Error(`mailbox ${secret.mailboxId}: incomplete credentials`);
}
