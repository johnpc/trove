import type { Folder, FolderRow } from './places';
import type { IncomingMessage, MailboxRow, MessageRow } from './types';

/** Persistence the sync needs; the data client implements it, tests fake it. */
export interface Store {
  listMessages(mailboxId: string): Promise<MessageRow[]>;
  existingExternalIds(mailboxId: string): Promise<Set<string>>;
  knownSenderAddresses(owner: string): Promise<Set<string>>;
  /** The new row's id (null if the table handed none back). */
  createMessage(mailbox: MailboxRow, m: IncomingMessage, kept: boolean): Promise<string | null>;
  upsertKnownSender(owner: string, address: string, name: string | null): Promise<void>;
  markRemote(messageIds: string[], remoteArchived: boolean): Promise<void>;
  markRemoteRead(messageIds: string[], remoteRead: boolean): Promise<void>;
  /** The provider's read state, taken as ours: `read` and `remoteRead` together. */
  setRead(messageIds: string[], read: boolean): Promise<void>;
  markRemoteFolder(messageIds: string[], remoteFolder: string | null): Promise<void>;
  /** The mailbox's folders as the sync tracks them (with their own cursors). */
  folderRows(mailboxId: string): Promise<FolderRow[]>;
  /** The folder was pulled now, up to `syncCursor`. */
  updateFolderCursor(folderId: string, syncCursor: string, pulledAt: string): Promise<void>;
  /** The folder had its turn but told us nothing new to resume from. */
  touchFolder(folderId: string, pulledAt: string): Promise<void>;
  /** Fold a duplicate row's decisions onto the row that survives. */
  mergeInto(
    messageId: string,
    patch: { kept?: boolean; archivedAt?: string; read?: boolean; folder?: string },
  ): Promise<void>;
  /** Back to the inbox, locally: the folder the user chose no longer exists. */
  unfile(messageIds: string[]): Promise<void>;
  /** The mailbox's Folder rows become exactly `folders` (create, rename, drop). */
  replaceFolders(mailbox: MailboxRow, folders: Folder[]): Promise<void>;
  deleteMessages(messageIds: string[]): Promise<void>;
  /** Move up to `limit` bodies still sitting on Message rows into MessageBody. */
  splitBodies(mailboxId: string, limit: number): Promise<number>;
  /** The row's attachments text, looked up after the fact (fillAttachments.ts). */
  setAttachments(messageId: string, attachments: string): Promise<void>;
  updateMailbox(
    id: string,
    patch: {
      syncCursor?: string;
      lastSyncedAt?: string;
      knownSendersAt?: string;
      syncStatus: 'SYNCING' | 'READY' | 'ERROR';
      syncError?: string | null;
    },
  ): Promise<void>;
}
