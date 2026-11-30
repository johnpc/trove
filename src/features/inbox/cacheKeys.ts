/** The react-query keys every list and message read shares, in one place so a
 * triage write can patch all of them without the API modules importing each other. */
export const INBOX_KEY = ['inbox'] as const;
export const ARCHIVE_KEY = ['archive'] as const;
export const messageKey = (id: string) => ['message', id] as const;
