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
  /** Set when the provider had it filed in a folder, not in the inbox. */
  folder?: string | null;
  /** RFC 5322 Message-ID, for replies to thread on. */
  messageId: string | null;
  /** Gmail's thread, for replies to join. */
  threadId: string | null;
  /** The References header as received: the thread so far. */
  references: string | null;
  /** RFC 2369 List-Unsubscribe as received ("<mailto:…>, <https://…>"), and
   * RFC 8058 List-Unsubscribe-Post when the list takes a one-click POST. */
  unsubscribe?: string | null;
  unsubscribePost?: string | null;
}

export interface PullResult {
  messages: IncomingMessage[];
  /** Where the next pull resumes. */
  cursor: string;
}

/** What a mail provider must offer the sync, whatever the protocol. */
export interface MailProvider {
  /** New inbox mail since `cursor` (null = first pull, recent mail only).
   * `have` lets a provider whose cursor went stale page back only as far as
   * mail we already hold, instead of taking the newest few and losing the rest. */
  pullInbox(cursor: string | null, have: ReadonlySet<string>): Promise<PullResult>;
  /** The same for one folder, so mail filed by a rule is not invisible here. */
  pullFolder(folder: string, cursor: string | null): Promise<PullResult>;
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
  /** Read state of everything in the provider's inbox right now, by external id. */
  inboxReadStates(): Promise<Map<string, boolean>>;
  /** The clean-up works on the PROVIDER's inbox, not on the rows Trove has
   * pulled: how many messages there arrived before the cutoff, and archiving
   * them all except the given external ids (Trove's kept mail). */
  countBefore(cutoffIso: string): Promise<number>;
  archiveBefore(cutoffIso: string, except: ReadonlySet<string>): Promise<number>;
}

/** The Mailbox row fields the sync reads and writes. */
export interface MailboxRow {
  id: string;
  owner: string;
  provider: 'GMAIL' | 'IMAP';
  syncCursor: string | null;
  /** When the Sent folder was last read for known senders; null = never. */
  knownSendersAt?: string | null;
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
  /** The explicit "don't sweep this" mark, and when the row was written —
   * both needed to fold duplicate rows without losing a decision. */
  kept?: boolean | null;
  createdAt?: string | null;
}

export type { Store } from './storeTypes';
