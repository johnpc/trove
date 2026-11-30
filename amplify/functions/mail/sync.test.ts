import { describe, it, expect, vi } from 'vitest';
import { dropDuplicates, pushDecisions, syncMailbox } from './sync';
import type { MailProvider, MailboxRow, MessageRow, Store } from './types';

const mailbox: MailboxRow = { id: 'mb', owner: 'u::u', provider: 'GMAIL', syncCursor: null };
const incoming = (externalId: string, fromAddress: string) => ({
  externalId,
  fromName: 'x',
  fromAddress,
  subject: 's',
  snippet: 'p',
  body: 'b',
  receivedAt: '2026-01-01T00:00:00Z',
  read: false,
  messageId: null,
  bodyHtml: null,
  references: null,
  threadId: null,
});

function fakeStore(
  rows: MessageRow[] = [],
  known: string[] = [],
  existing: string[] = [],
): Store & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    listMessages: async () => rows,
    existingExternalIds: async () => new Set(existing),
    knownSenderAddresses: async () => new Set(known),
    createMessage: async (_mb, m, kept) => void calls.push(`create ${m.externalId} kept=${kept}`),
    upsertKnownSender: async (_o, address) => void calls.push(`known ${address}`),
    markRemote: async (ids, remote) => void calls.push(`remote ${ids.join(',')}=${remote}`),
    markRemoteRead: async (ids, read) => void calls.push(`remoteRead ${ids.join(',')}=${read}`),
    deleteMessages: async (ids) => void calls.push(`delete ${ids.join(',')}`),
    updateMailbox: async (_id, patch) =>
      void calls.push(
        `mailbox ${patch.syncStatus}${patch.syncCursor ? ' cursor=' + patch.syncCursor : ''}${patch.syncError ? ' err=' + patch.syncError : ''}`,
      ),
  };
}
const provider = (over: Partial<MailProvider> = {}): MailProvider => ({
  pullInbox: async () => ({
    messages: [incoming('a', 'mom@x.io'), incoming('b', 'shop@x.io'), incoming('c', 'dup@x.io')],
    cursor: 'h2',
  }),
  sentRecipients: async () => [
    { address: 'mom@x.io', name: 'Mom' },
    { address: 'old@x.io', name: null },
  ],
  archive: vi.fn(async () => {}),
  restore: vi.fn(async () => {}),
  markRead: vi.fn(async () => {}),
  ...over,
});

describe('syncMailbox', () => {
  it('learns new senders, keeps mail from them, skips what it already has, and records the cursor', async () => {
    const store = fakeStore([], ['old@x.io'], ['c']);
    await syncMailbox(mailbox, provider(), store);
    expect(store.calls).toEqual([
      'mailbox SYNCING',
      'known mom@x.io',
      'create a kept=true',
      'create b kept=false',
      'mailbox READY cursor=h2',
    ]);
  });
  it('records the error on the mailbox and rethrows', async () => {
    const store = fakeStore();
    await expect(
      syncMailbox(
        mailbox,
        provider({
          pullInbox: async () => {
            throw new Error('token revoked');
          },
        }),
        store,
      ),
    ).rejects.toThrow('token revoked');
    expect(store.calls.at(-1)).toBe('mailbox ERROR err=token revoked');
  });
});

describe('pushDecisions', () => {
  it('archives what the user archived, restores what they undid, and skips rows already in sync or without an id', async () => {
    const rows: MessageRow[] = [
      { id: '1', externalId: 'x1', archivedAt: 't', remoteArchived: null },
      { id: '2', externalId: 'x2', archivedAt: 't', remoteArchived: true },
      { id: '3', externalId: 'x3', archivedAt: null, remoteArchived: true },
      { id: '4', externalId: null, archivedAt: 't', remoteArchived: null },
    ];
    const p = provider();
    const store = fakeStore(rows);
    await pushDecisions(mailbox, p, store);
    expect(p.archive).toHaveBeenCalledWith(['x1']);
    expect(p.restore).toHaveBeenCalledWith(['x3']);
    expect(store.calls).toEqual(['remote 1=true', 'remote 3=false']);
  });
});

describe('dropDuplicates', () => {
  it('keeps the first row per external id and deletes the rest', async () => {
    const rows: MessageRow[] = [
      { id: '1', externalId: 'a', archivedAt: null, remoteArchived: null },
      { id: '2', externalId: 'a', archivedAt: null, remoteArchived: null },
      { id: '3', externalId: null, archivedAt: null, remoteArchived: null },
      { id: '4', externalId: 'b', archivedAt: null, remoteArchived: null },
      { id: '5', externalId: 'a', archivedAt: null, remoteArchived: null },
    ];
    const store = fakeStore(rows);
    await dropDuplicates(mailbox, store);
    expect(store.calls).toEqual(['delete 2,5']);
    const clean = fakeStore([rows[0], rows[3]]);
    await dropDuplicates(mailbox, clean);
    expect(clean.calls).toEqual([]);
  });
});

describe('pushDecisions · read state', () => {
  it('pushes read and unread changes once, grouped, and skips rows never synced', async () => {
    const store = fakeStore([
      {
        id: '1',
        externalId: 'x1',
        archivedAt: null,
        remoteArchived: false,
        read: true,
        remoteRead: false,
      },
      {
        id: '2',
        externalId: 'x2',
        archivedAt: null,
        remoteArchived: false,
        read: true,
        remoteRead: false,
      },
      {
        id: '3',
        externalId: 'x3',
        archivedAt: null,
        remoteArchived: false,
        read: false,
        remoteRead: true,
      },
      {
        id: '4',
        externalId: 'x4',
        archivedAt: null,
        remoteArchived: false,
        read: true,
        remoteRead: true,
      },
      {
        id: '5',
        externalId: 'x5',
        archivedAt: null,
        remoteArchived: false,
        read: true,
        remoteRead: null,
      },
      {
        id: '6',
        externalId: null,
        archivedAt: null,
        remoteArchived: null,
        read: false,
        remoteRead: true,
      },
    ]);
    const p = provider();
    await pushDecisions(mailbox, p, store);
    expect(p.markRead).toHaveBeenCalledWith(['x1', 'x2'], true);
    expect(p.markRead).toHaveBeenCalledWith(['x3'], false);
    expect(p.markRead).toHaveBeenCalledTimes(2);
    expect(store.calls).toEqual(['remoteRead 1,2=true', 'remoteRead 3=false']);
  });
});
