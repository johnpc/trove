/** The react-query keys every list and message read shares, in one place so a
 * triage write can patch all of them without the API modules importing each other. */
export const INBOX_KEY = ['inbox'] as const;
export const ARCHIVE_KEY = ['archive'] as const;
export const messageKey = (id: string) => ['message', id] as const;
export const FOLDERS_KEY = ['folders'] as const;
/** Prefix of every folder list, for patches that must reach them all. */
export const FOLDER_LISTS = ['folder'] as const;
export const folderKey = (mailboxId: string, folderId: string) =>
  [...FOLDER_LISTS, mailboxId, folderId] as const;
/** Prefix of every server-search result list, and one search's key. */
export const SEARCH_LISTS = ['search'] as const;
export const searchKey = (mailboxId: string | null, query: string) =>
  [...SEARCH_LISTS, mailboxId ?? '*', query] as const;
