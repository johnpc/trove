/** Shapes of the Gmail REST responses the sync reads. */
export interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  id_token?: string;
}
interface GmailHeader {
  name: string;
  value: string;
}
export interface GmailPart {
  mimeType?: string;
  /** Set on a part that is a file: an attachment, or an inline image. */
  filename?: string;
  /** Small parts carry `data`; a file is fetched by its `attachmentId`. */
  body?: { data?: string; attachmentId?: string; size?: number };
  parts?: GmailPart[];
}
export interface GmailMessage {
  id: string;
  threadId?: string;
  snippet?: string;
  labelIds?: string[];
  internalDate?: string;
  payload?: GmailPart & { headers?: GmailHeader[] };
}
export interface ListResponse {
  messages?: { id: string }[];
  nextPageToken?: string;
}
export interface HistoryResponse {
  history?: { messagesAdded?: { message: { id: string; labelIds?: string[] } }[] }[];
  historyId?: string;
  nextPageToken?: string;
}

/** Thrown when the provider is rate-limited: nothing is wrong with the mailbox,
 * the sync simply continues on the next tick. */
export class RateLimited extends Error {}

/** Parses a Gmail API response, turning HTTP errors into exceptions. */
export async function json<T>(res: Response): Promise<T> {
  if (res.ok) return (await res.json()) as T;
  const body = (await res.text()).slice(0, 300);
  const quota = res.status === 429 || (res.status === 403 && body.includes('Quota exceeded'));
  const message = `Gmail ${res.status}: ${body}`;
  throw quota ? new RateLimited(message) : new Error(message);
}
