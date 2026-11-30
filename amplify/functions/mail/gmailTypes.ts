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
  body?: { data?: string };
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
}

/** Parses a Gmail API response, turning HTTP errors into exceptions. */
export async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(`Gmail ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return (await res.json()) as T;
}
