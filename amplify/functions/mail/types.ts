/** Provider-neutral shapes the sync works with. */
import type { Folder, MessagePlace } from './places';
import type { PullResult } from './incoming';
export type { Folder, MessagePlace } from './places';
export type { IncomingMessage, PullResult } from './incoming';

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
  /** The files on messages synced before attachments were kept: encoded per
   * external id (attachments.ts), "[]" for none or for a message gone from the provider. */
  attachmentsOf(rows: readonly AttachmentLookup[]): Promise<Map<string, string>>;
}

/** A message to look attachments up for: the provider's id and where it holds it. */
export interface AttachmentLookup {
  externalId: string;
  place: MessagePlace;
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
  /** The files that came with it (attachments.ts); null = never looked. */
  attachments?: string | null;
}

export type { Store } from './storeTypes';
