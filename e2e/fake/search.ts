/** searchMail(query, mailboxId?) against the fake: the "provider" is the
 * store itself — rows AND their bodies (the server reads bodies, the client's
 * own filter cannot) — plus the mail that exists only at the provider, which
 * a hit imports as an archived or filed row, exactly like the Lambda. */
import { mentionsAll, searchWords } from '../../amplify/functions/mail/searchWords';
import { str, type JsonObject } from './json';
import type { GraphqlReply } from './graphql';
import type { Row, Store } from './store';

const STAMP = () => new Date().toISOString();

function importRemote(store: Store, owner: string, mailboxId: string, i: number): Row {
  const { message } = store.remote[i];
  const id = `remote-${String(i + 1).padStart(2, '0')}`;
  const now = STAMP();
  const row: Row = {
    __typename: 'Message',
    id,
    owner,
    createdAt: now,
    updatedAt: now,
    mailboxId,
    fromName: message.fromName,
    fromAddress: message.fromAddress,
    subject: message.subject,
    snippet: message.body.split('\n')[0],
    body: '',
    to: null,
    cc: null,
    bodyHtml: null,
    receivedAt: message.receivedAt,
    read: true,
    remoteRead: true,
    kept: false,
    remoteArchived: !message.folder,
    // Like the Lambda: placed where the provider has it, nothing written as null.
    ...(message.folder
      ? { folder: message.folder, remoteFolder: message.folder }
      : { archivedAt: now }),
    externalId: `remote:${i}`,
    attachments: null,
  };
  store.Message.push(row);
  store.MessageBody.push({
    __typename: 'MessageBody',
    id,
    owner,
    createdAt: now,
    updatedAt: now,
    body: message.body,
    bodyHtml: null,
    bodyHtmlPacked: null,
  });
  return row;
}

export function searchMail(variables: JsonObject, owner: string, store: Store): GraphqlReply {
  const words = searchWords(str(variables.query));
  const only = str(variables.mailboxId);
  const inScope = (mailboxId: string) =>
    store.Mailbox.some((m) => m.owner === owner && m.id === mailboxId) &&
    (!only || mailboxId === only);
  if (words.length === 0) return { data: { searchMail: [] } };
  const hay = (r: Row) => {
    const body = store.MessageBody.find((b) => b.id === r.id)?.body ?? '';
    return `${r.fromName} ${r.fromAddress} ${r.subject} ${r.snippet} ${body}`;
  };
  const held = store.Message.filter(
    (r) => r.owner === owner && inScope(String(r.mailboxId)) && mentionsAll(hay(r), words),
  );
  const imported = store.remote.flatMap(({ mailboxId, message }, i) => {
    const text = `${message.fromName} ${message.fromAddress} ${message.subject} ${message.body}`;
    if (!inScope(mailboxId) || !mentionsAll(text, words)) return [];
    if (store.Message.some((r) => r.externalId === `remote:${i}`)) return [];
    return [importRemote(store, owner, mailboxId, i)];
  });
  const rows = [...held, ...imported].sort((a, b) =>
    String(b.receivedAt).localeCompare(String(a.receivedAt)),
  );
  return { data: { searchMail: rows } };
}
