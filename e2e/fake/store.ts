/** In-memory rows shaped like the AppSync models, built from the seed fixtures
 * so the fake inbox is the SAME demo inbox the real seed creates. */
import { MAILBOXES, SENT_FOLDER } from '../../amplify/seed/fixtures/mailboxes';
import { KNOWN_SENDERS } from '../../amplify/seed/fixtures/knownSenders';
import { MESSAGES } from '../../amplify/seed/fixtures/messages';
import { REMOTE, type RemoteFixture } from './remote';

export interface Row {
  __typename: string;
  id: string;
  owner: string;
  createdAt: string;
  updatedAt: string;
  [field: string]: string | number | boolean | null;
}

export interface Store {
  /** Where this fake serves files from (attachment links point here). */
  origin: string;
  /** HTML the body row could not hold, by message id: messageHtmlUrl serves it. */
  atProvider: Record<string, string>;
  /** Every message sendMail took, so a test can see what was sent. */
  sent: { to: string; attachments: string }[];
  /** Mail only the provider holds, by mailbox id: searchMail imports a hit. */
  remote: { mailboxId: string; message: RemoteFixture }[];
  Mailbox: Row[];
  MessageBody: Row[];
  Folder: Row[];
  KnownSender: Row[];
  Message: Row[];
}

const STAMP = '2026-11-29T12:00:00.000Z';
/** The fake's mailboxes have synced (a real one always has): the foot of a
 * list says when, and a list that had never synced said nothing at all. */
const SYNCED_AT = new Date(Date.now() - 2 * 60_000).toISOString();
const pad = (n: number) => String(n + 1).padStart(2, '0');
/** The fake's stand-in for an Informed Delivery digest: a newsletter whose HTML
 * "was too large to keep" and is fetched from the provider when opened. */
const AT_PROVIDER_SUBJECT = 'Saturday: markets, a rocket, and the week in five charts';
const atProviderIndex = MESSAGES.findIndex((m) => m.subject === AT_PROVIDER_SUBJECT);

export function createStore(owner: string, origin = 'http://127.0.0.1:8097'): Store {
  const meta = (typename: string, id: string): Row => ({
    __typename: typename,
    id,
    owner,
    createdAt: STAMP,
    updatedAt: STAMP,
  });
  const mailboxes = MAILBOXES.map((m, i) => ({
    ...meta('Mailbox', `mailbox-${pad(i)}`),
    key: m.key,
    provider: 'DEMO',
    address: m.address,
    displayName: m.displayName,
    color: m.color,
    lastSyncedAt: SYNCED_AT,
    syncStatus: 'READY',
  }));
  const known = new Set(KNOWN_SENDERS.map((s) => s.address.toLowerCase()));
  return {
    origin,
    atProvider: {
      [`message-${pad(atProviderIndex)}`]: MESSAGES[atProviderIndex].bodyHtml ?? '',
    },
    sent: [],
    remote: REMOTE.map((message) => ({
      mailboxId: mailboxes.find((mb) => mb.key === message.mailbox)?.id ?? '',
      message,
    })),
    Mailbox: mailboxes,
    Folder: MAILBOXES.flatMap((m, i) => [
      {
        ...meta('Folder', `folder-${pad(i)}-sent`),
        mailboxId: mailboxes[i].id,
        ...SENT_FOLDER,
        syncCursor: null,
      },
      ...m.folders.map((name, j) => ({
        ...meta('Folder', `folder-${pad(i)}-${pad(j)}`),
        mailboxId: mailboxes[i].id,
        externalId: name,
        name,
        role: null,
        syncCursor: null,
      })),
    ]),
    KnownSender: KNOWN_SENDERS.map((s, i) => ({
      ...meta('KnownSender', `sender-${pad(i)}`),
      address: s.address,
      name: s.name,
      lastSentAt: s.lastSentAt,
    })),
    MessageBody: MESSAGES.map((m, i) => ({
      ...meta('MessageBody', `message-${pad(i)}`),
      body: m.body,
      bodyHtml: i === atProviderIndex ? null : (m.bodyHtml ?? null),
      bodyHtmlPacked: i === atProviderIndex ? 'at-provider:' : null,
    })),
    Message: MESSAGES.map((m, i) => ({
      ...meta('Message', `message-${pad(i)}`),
      mailboxId: mailboxes.find((mb) => mb.key === m.mailbox)?.id ?? '',
      fromName: m.fromName,
      fromAddress: m.fromAddress,
      subject: m.subject,
      snippet: m.snippet,
      // Bodies live in their own rows, as in production.
      body: '',
      to: m.to ?? null,
      cc: m.cc ?? null,
      bodyHtml: null,
      receivedAt: m.receivedAt,
      unsubscribe: m.unsubscribe ?? null,
      unsubscribePost: m.unsubscribePost ?? null,
      attachments: m.attachments ?? null,
      messageId: m.messageId ?? null,
      references: m.references ?? null,
      read: false,
      remoteRead: false,
      kept: known.has(m.fromAddress.toLowerCase()),
      // Never written for an inbox row — as in production, where a null here
      // would be a NULL attribute and `attributeExists` would count it.
      ...(m.folder ? { folder: m.folder } : {}),
    })),
  };
}
