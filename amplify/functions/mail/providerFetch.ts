import { simpleParser, type ParsedMail } from 'mailparser';
import type { SecretRow } from './handlers';
import { refreshAccessToken, type GoogleApp } from './gmailAuth';
import { firstExisting } from './imap';
import { ARCHIVE_FOLDERS } from './imapFolders';
import { openImap, withSession, type ImapSession } from './imapSession';

/** What a fetch needs to know about the message: the provider's id and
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

/** One way in per provider: Gmail by its API (a fresh access token), IMAP by
 * a session on the mailbox's own credentials. */
export interface ProviderReads<T> {
  gmail: (token: string, fetchImpl: typeof fetch) => Promise<T>;
  imap: (session: ImapSession) => Promise<T>;
}

/** IMAP keeps no part fetch worth the name: the message is read again where
 * the provider holds it and parsed whole. */
export async function imapParsed(c: ImapSession, place: AttachmentPlace): Promise<ParsedMail> {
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
  return simpleParser(fetched.source);
}

/** A way to open a session on an IMAP mailbox's credentials — as many times
 * as a caller needs (folders searched side by side) — or null for any other
 * mailbox. */
export function imapOpener(secret: SecretRow, deps: BytesDeps = {}): (() => ImapSession) | null {
  if (secret.provider !== 'IMAP' || !secret.imapHost || !secret.imapUser || !secret.imapPassword)
    return null;
  const acct = {
    host: secret.imapHost,
    port: secret.imapPort ?? 993,
    username: secret.imapUser,
    password: secret.imapPassword,
  };
  return deps.openImap ? () => deps.openImap!(acct) : () => openImap(acct);
}

/** Read something of one message from the provider behind a mailbox's credentials. */
export async function fromProvider<T>(
  secret: SecretRow,
  google: GoogleApp,
  reads: ProviderReads<T>,
  deps: BytesDeps = {},
): Promise<T> {
  if (secret.provider === 'GMAIL' && secret.refreshToken) {
    const token = await (deps.refresh ?? refreshAccessToken)(google, secret.refreshToken);
    return reads.gmail(token, deps.fetchImpl ?? fetch);
  }
  const open = imapOpener(secret, deps);
  if (open) return withSession(open, reads.imap);
  throw new Error(`mailbox ${secret.mailboxId}: incomplete credentials`);
}
