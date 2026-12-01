/** Where mail lives at the provider: folders, and a message's current place. */

/** Where the provider holds a message right now: archived, filed, or the inbox. */
export interface MessagePlace {
  archived: boolean;
  folder: string | null;
}

/** A place mail can be filed: the provider's id (label id / IMAP path) and a
 * name. `role` marks the folders every mailbox has by nature — so far Sent,
 * which the list shows addressed to whoever received the mail. */
export interface Folder {
  id: string;
  name: string;
  role?: 'sent' | null;
}

/** A folder as the sync tracks it: the provider's id, and where its own pull
 * resumes (mail filed by a provider rule never passes through the inbox). */
export interface FolderRow {
  id: string;
  externalId: string;
  name: string;
  syncCursor: string | null;
  lastPulledAt: string | null;
}
