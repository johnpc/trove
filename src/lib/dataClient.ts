/**
 * Shared Amplify Data client, typed against the backend Schema.
 *
 * Every Trove model is owner-scoped, so the client always speaks `userPool`:
 * the signed-in user's JWT is what AppSync filters rows by. There is no guest
 * read path (an inbox is private by definition).
 */
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

export const dataClient = generateClient<Schema>({ authMode: 'userPool' });

/**
 * Unwrap an Amplify list/get/update result, THROWING when the call returned
 * GraphQL errors. Amplify resolves (never rejects) on a failed request — it
 * hands back `{ data: [], errors: [...] }` — so a transient failure otherwise
 * looks identical to "genuinely empty". Throwing lets react-query surface it.
 */
export function unwrap<T>(result: { data: T; errors?: readonly { message: string }[] }): T {
  if (result.errors?.length) throw new Error(result.errors.map((e) => e.message).join('; '));
  return result.data;
}

export type MailboxRecord = Schema['Mailbox']['type'];
export type MessageRecord = Schema['Message']['type'];
export type FolderRecord = Schema['Folder']['type'];
