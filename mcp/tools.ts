/** The tools, as plain functions over a GraphQL client: what each does and
 * says is here; server.ts only wires them to MCP. Reads are the app's own
 * reads; writes are the app's own writes (a triage patch, a send) and are
 * named as verbs so a caller means them. */
import * as api from './api';
import type { Gql } from './gql';
import { attachmentNames, bodyText, placeOf, rowLines, type Names } from './text';

export interface Ctx {
  gql: Gql;
}

const names = async (gql: Gql): Promise<Names> => ({
  mailboxes: await api.mailboxes(gql),
  folders: await api.folders(gql),
});

const inScope = (list: api.Row[], mailboxId?: string) =>
  mailboxId ? list.filter((r) => r.mailboxId === mailboxId) : list;

export async function listMailboxes({ gql }: Ctx): Promise<string> {
  const list = await api.mailboxes(gql);
  if (!list.length) return 'No mailboxes connected.';
  return list
    .map(
      (m) =>
        `${m.id} | ${m.address} | ${m.displayName} | ${m.provider ?? '?'} | ${m.syncStatus ?? '?'}${m.syncError ? ` (${m.syncError})` : ''} | last sync ${m.lastSyncedAt ?? 'never'}`,
    )
    .join('\n');
}

export interface ListArgs {
  mailboxId?: string;
  kind?: 'all' | 'unread' | 'kept';
  limit?: number;
}
/** The inbox as Trove holds it: what the sweep works on. */
export async function listInbox({ gql }: Ctx, args: ListArgs): Promise<string> {
  const [list, n] = await Promise.all([api.inbox(gql), names(gql)]);
  const kind = args.kind ?? 'all';
  const rows = inScope(list, args.mailboxId).filter((r) =>
    kind === 'unread' ? !r.read : kind === 'kept' ? r.kept : true,
  );
  return `${rows.length} in the inbox${args.mailboxId ? ' of that mailbox' : ''}${kind !== 'all' ? ` (${kind})` : ''}\n${rowLines(rows.slice(0, args.limit ?? 50), n)}`;
}

export async function listArchive({ gql }: Ctx, args: ListArgs): Promise<string> {
  const [list, n] = await Promise.all([api.archived(gql), names(gql)]);
  const rows = inScope(list, args.mailboxId);
  return `${rows.length} archived\n${rowLines(rows.slice(0, args.limit ?? 50), n)}`;
}

/** Search at the mail server (bodies, Archive, Sent, folders), every mailbox
 * or one; hits Trove never pulled are imported and come back as rows. */
export async function searchMail({ gql }: Ctx, args: { query: string; mailboxId?: string }) {
  const [hits, n] = await Promise.all([
    api.search(gql, args.query, args.mailboxId ?? null),
    names(gql),
  ]);
  return `${hits.length} found for “${args.query}”${args.mailboxId ? ' in that mailbox' : ''}\n${rowLines(hits, n)}`;
}

export async function readMessage({ gql }: Ctx, args: { id: string }): Promise<string> {
  const [{ getMessage: m, getMessageBody: b }, n] = await Promise.all([
    api.message(gql, args.id),
    names(gql),
  ]);
  if (!m) return `No message ${args.id}.`;
  const { text, links } = bodyText(b?.body, b?.bodyHtml);
  const files = attachmentNames(m.attachments);
  const head = [
    `From: ${m.fromName} <${m.fromAddress}>`,
    `To: ${m.to ?? ''}`,
    `Date: ${m.receivedAt}`,
    `Subject: ${m.subject}`,
    `Where: ${placeOf(m, n)}${m.kept ? ' · kept' : ''}${m.read ? '' : ' · unread'}`,
    files.length ? `Attachments: ${files.join(', ')}` : '',
    `Reply with: inReplyTo=${m.messageId ?? '-'} threadId=${m.threadId ?? '-'}`,
  ].filter(Boolean);
  return `${head.join('\n')}\n\n${text}${links.length ? `\n\nLinks:\n${links.slice(0, 40).join('\n')}` : ''}`;
}
