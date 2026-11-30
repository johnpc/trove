/** Provider-neutral shapes the sync works with. */
import type { Folder, MessagePlace } from './places';
export type { Folder, MessagePlace } from './places';

/** One email as the provider hands it over, before it becomes a Message row. */
export interface IncomingMessage {
  externalId: string;
  fromName: string;
  fromAddress: string;
  subject: string;
  snippet: string;
  body: string;
  /** The sender's HTML part, when the message had one. */
  bodyHtml: string | null;
  receivedAt: string;
  /** The provider's read state. */
  read: boolean;
  /** The To / Cc lines as received, for reply-all. */
  to: string | null;
  cc: string | null;
  /** RFC 5322 Message-ID, for replies to thread on. */
  messageId: string | null;
  /** Gmail's thread, for replies to join. */
  threadId: string | null;
  /** The References header as received: the thread so far. */
  references: string | null;
}

export interface PullResult {
  messages: IncomingMessage[];
  /** Where the next pull resumes. */
  cursor: string;
}

/** What a mail provider must offer the sync, whatever the protocol. */
export interface MailProvider {
  /** New inbox mail since `cursor` (null = first pull, recent mail only). */
  pullInbox(cursor: string | null): Promise<PullResult>;
  /** Addresses the user has written to; mail from them is kept by default. */
  sentRecipients(): Promise<{ address: string; name: string | null }[]>;
  /** Mirror an archive / a restore to the provider. */
  archive(externalIds: string[]): Promise<void>;
  restore(externalIds: string[]): Promise<void>;
  /** Mirror read / unread to the provider. `where` is where the provider
   * currently has these messages (IMAP must open that folder to flag them). */
  markRead(externalIds: string[], read: boolean, where: MessagePlace): Promise<void>;
  /** The folders (Gmail: labels) a message can be filed under. */
  folders(): Promise<Folder[]>;
  /** Move messages between folders; null is the inbox. */
  move(externalIds: string[], from: string | null, to: string | null): Promise<void>;
}

/** The Mailbox row fields the sync reads and writes. */
export interface MailboxRow {
  id: string;
  owner: string;
  provider: 'GMAIL' | 'IMAP';
  syncCursor: string | null;
}

/** A Message row as the sync sees it. */
export interface MessageRow {
  id: string;
  externalId: string | null;
  archivedAt: string | null;
  remoteArchived: boolean | null;
  /** Local read state and what the provider last showed; absent = unknown. */
  read?: boolean | null;
  remoteRead?: boolean | null;
  /** Where the user filed it (null = inbox) and where the provider has it. */
  folder?: string | null;
  remoteFolder?: string | null;
}

/** Persistence the sync needs; the data client implements it, tests fake it. */
export interface Store {
  listMessages(mailboxId: string): Promise<MessageRow[]>;
  existingExternalIds(mailboxId: string): Promise<Set<string>>;
  knownSenderAddresses(owner: string): Promise<Set<string>>;
  createMessage(mailbox: MailboxRow, m: IncomingMessage, kept: boolean): Promise<void>;
  upsertKnownSender(owner: string, address: string, name: string | null): Promise<void>;
  markRemote(messageIds: string[], remoteArchived: boolean): Promise<void>;
  markRemoteRead(messageIds: string[], remoteRead: boolean): Promise<void>;
  markRemoteFolder(messageIds: string[], remoteFolder: string | null): Promise<void>;
  /** Back to the inbox, locally: the folder the user chose no longer exists. */
  unfile(messageIds: string[]): Promise<void>;
  /** The mailbox's Folder rows become exactly `folders` (create, rename, drop). */
  replaceFolders(mailbox: MailboxRow, folders: Folder[]): Promise<void>;
  deleteMessages(messageIds: string[]): Promise<void>;
  updateMailbox(
    id: string,
    patch: {
      syncCursor?: string;
      lastSyncedAt?: string;
      syncStatus: 'SYNCING' | 'READY' | 'ERROR';
      syncError?: string | null;
    },
  ): Promise<void>;
}
