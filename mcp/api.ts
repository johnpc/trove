/** Trove's API as the MCP tools use it: the same reads and writes the app
 * makes, over GraphQL. Rows carry what a list row carries; a body is read
 * by id when a message is opened. */
import type { Gql } from './gql';

export interface Mailbox {
  id: string;
  address: string;
  displayName: string;
  provider: string | null;
  syncStatus: string | null;
  syncError: string | null;
  lastSyncedAt: string | null;
}
export interface Row {
  id: string;
  mailboxId: string;
  fromName: string;
  fromAddress: string;
  to: string | null;
  subject: string;
  snippet: string;
  receivedAt: string;
  read: boolean | null;
  kept: boolean | null;
  archivedAt: string | null;
  folder: string | null;
  attachments: string | null;
  messageId: string | null;
  threadId: string | null;
  references: string | null;
}
export interface Folder {
  mailboxId: string;
  externalId: string;
  name: string;
}
export interface Body {
  body: string;
  bodyHtml: string | null;
}

const ROW = `id mailboxId fromName fromAddress to subject snippet receivedAt read kept archivedAt folder attachments messageId threadId references`;
type Page<T> = { items: T[]; nextToken: string | null };

export const mailboxes = (gql: Gql) =>
  gql<{ listMailboxes: Page<Mailbox> }>(
    `query { listMailboxes(limit: 100) { items { id address displayName provider syncStatus syncError lastSyncedAt } nextToken } }`,
  ).then((d) => d.listMailboxes.items);

export const folders = (gql: Gql) =>
  gql<{ listFolders: Page<Folder> }>(
    `query { listFolders(limit: 500) { items { mailboxId externalId name } nextToken } }`,
  ).then((d) => d.listFolders.items);

/** Every row the filter admits, across pages (a list read is a scan). */
async function rows(gql: Gql, filter: Record<string, Record<string, string | boolean>>) {
  const out: Row[] = [];
  let nextToken: string | null = null;
  do {
    const page: { listMessages: Page<Row> } = await gql(
      `query($filter: ModelMessageFilterInput, $nextToken: String) { listMessages(filter: $filter, limit: 500, nextToken: $nextToken) { items { ${ROW} } nextToken } }`,
      { filter, nextToken },
    );
    out.push(...page.listMessages.items);
    nextToken = page.listMessages.nextToken;
  } while (nextToken);
  return out.sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
}

export const inbox = (gql: Gql) =>
  rows(gql, { archivedAt: { attributeExists: false }, folder: { attributeExists: false } });
export const archived = (gql: Gql) => rows(gql, { archivedAt: { attributeExists: true } });

/** The mail server's own search (see amplify/functions/mail/search.ts). */
export const search = (gql: Gql, query: string, mailboxId: string | null) =>
  gql<{ searchMail: (Row | null)[] | null }>(
    `query($query: String!, $mailboxId: ID) { searchMail(query: $query, mailboxId: $mailboxId) { ${ROW} } }`,
    { query, mailboxId },
  ).then((d) => (d.searchMail ?? []).filter((r): r is Row => r !== null));

/** The row and its body, two reads (the body lives in its own table). */
export async function message(gql: Gql, id: string) {
  const [row, body] = await Promise.all([
    gql<{ getMessage: Row | null }>(`query($id: ID!) { getMessage(id: $id) { ${ROW} } }`, { id }),
    gql<{ getMessageBody: Body | null }>(
      `query($id: ID!) { getMessageBody(id: $id) { body bodyHtml } }`,
      { id },
    ),
  ]);
  return { getMessage: row.getMessage, getMessageBody: body.getMessageBody };
}
