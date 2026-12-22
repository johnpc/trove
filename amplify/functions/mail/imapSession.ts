import { ImapFlow } from 'imapflow';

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
  list(): Promise<{ path: string; name?: string; specialUse?: string }[]>;
  fetchAll(
    range: string | number[],
    query: { uid?: boolean; envelope?: boolean; flags?: boolean; source?: boolean },
    options?: { uid?: boolean },
  ): Promise<ImapFetched[]>;
  search(query: ImapSearch, options?: { uid?: boolean }): Promise<number[] | false | undefined>;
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
/** The search terms we issue; imapflow ANDs an object's keys. */
export interface ImapSearch {
  header?: Record<string, string>;
  before?: Date;
  text?: string;
  or?: ImapSearch[];
}
export interface ImapFetched {
  uid: number;
  flags?: Set<string>;
  source?: Buffer;
  envelope?: {
    messageId?: string;
    date?: Date | string;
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
