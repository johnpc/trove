/** Where mail lives at the provider: folders, and a message's current place. */

/** Where the provider holds a message right now: archived, filed, or the inbox. */
export interface MessagePlace {
  archived: boolean;
  folder: string | null;
}

/** A place mail can be filed: the provider's id (label id / IMAP path) and a name. */
export interface Folder {
  id: string;
  name: string;
}
