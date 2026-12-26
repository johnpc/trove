/** The writes the tools make: a triage patch on a row (the app's own
 * updateMessage, mirrored to the provider by the sync) and a send. */
import type { Gql } from './gql';

export const patch = (gql: Gql, id: string, input: Record<string, string | boolean | null>) =>
  gql<{ updateMessage: { id: string } }>(
    `mutation($input: UpdateMessageInput!) { updateMessage(input: $input) { id } }`,
    { input: { id, ...input } },
  );

export interface Outgoing {
  mailboxId: string;
  to: string;
  cc?: string;
  subject: string;
  body: string;
  inReplyTo?: string;
  references?: string;
  threadId?: string;
}
export const send = (gql: Gql, m: Outgoing) =>
  gql<{ sendMail: boolean }>(
    `mutation($mailboxId: ID!, $to: String!, $cc: String, $subject: String!, $body: String!, $inReplyTo: String, $references: String, $threadId: String) { sendMail(mailboxId: $mailboxId, to: $to, cc: $cc, subject: $subject, body: $body, inReplyTo: $inReplyTo, references: $references, threadId: $threadId) }`,
    { ...m },
  ).then((d) => d.sendMail);
