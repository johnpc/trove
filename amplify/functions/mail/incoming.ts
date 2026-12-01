/** What a provider hands over on a pull, before any of it becomes rows. */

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
  /** The files that came with it, as JSON text (see attachments.ts); null = none. */
  attachments?: string | null;
}

export interface PullResult {
  messages: IncomingMessage[];
  /** Where the next pull resumes. */
  cursor: string;
}
