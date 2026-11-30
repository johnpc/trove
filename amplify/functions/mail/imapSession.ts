import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { htmlToText, snippetOf } from './address';
import type { IncomingMessage } from './types';

export interface ImapAccount {
  host: string;
  port: number;
  username: string;
  password: string;
}

/** Minimal view of imapflow we depend on, so tests can hand in a fake. */
export interface ImapSession {
  connect(): Promise<void>;
  logout(): Promise<void>;
  mailboxOpen(path: string): Promise<{ exists: number; uidNext?: number }>;
  list(): Promise<{ path: string }[]>;
  fetchAll(
    range: string | number[],
    query: { uid?: boolean; envelope?: boolean; flags?: boolean; source?: boolean },
    options?: { uid?: boolean },
  ): Promise<ImapFetched[]>;
  search(
    query: { header?: Record<string, string> },
    options?: { uid?: boolean },
  ): Promise<number[] | false | undefined>;
  messageMove(
    range: number[],
    destination: string,
    options?: { uid?: boolean },
  ): Promise<object | false>;
  /** File a raw message in a folder (the Sent copy of what SMTP delivered). */
  append(path: string, content: Buffer, flags?: string[]): Promise<object | false>;
  messageFlagsAdd(range: number[], flags: string[], options?: { uid?: boolean }): Promise<boolean>;
  messageFlagsRemove(
    range: number[],
    flags: string[],
    options?: { uid?: boolean },
  ): Promise<boolean>;
}
export interface ImapFetched {
  uid: number;
  flags?: Set<string>;
  source?: Buffer;
  envelope?: {
    messageId?: string;
    to?: { name?: string; address?: string }[];
    cc?: { name?: string; address?: string }[];
  };
}

export const openImap = (acct: ImapAccount): ImapSession =>
  new ImapFlow({
    host: acct.host,
    port: acct.port,
    secure: true,
    auth: { user: acct.username, pass: acct.password },
    logger: false,
  });

/** A raw RFC 822 message → the provider-neutral shape. */
export async function parseRaw(
  uid: number,
  source: Buffer,
  flags: Set<string> | undefined,
): Promise<IncomingMessage> {
  const mail = await simpleParser(source);
  const from = mail.from?.value[0];
  const body =
    (mail.text ?? '').trim() || (typeof mail.html === 'string' ? htmlToText(mail.html) : '');
  const address = (from?.address ?? '').toLowerCase();
  return {
    externalId: mail.messageId ?? `uid:${uid}`,
    messageId: mail.messageId ?? null,
    threadId: null,
    fromName: from?.name || address.split('@')[0] || 'Unknown',
    fromAddress: address,
    subject: mail.subject || '(no subject)',
    snippet: snippetOf(body),
    body,
    receivedAt: (mail.date ?? new Date()).toISOString(),
    read: Boolean(flags?.has('\\Seen')),
  };
}

/** Runs `fn` on a connected session and always logs out. */
export async function withSession<T>(
  open: () => ImapSession,
  fn: (c: ImapSession) => Promise<T>,
): Promise<T> {
  const client = open();
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.logout().catch(() => undefined);
  }
}
