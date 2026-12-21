import { describe, it, expect, vi, beforeEach } from 'vitest';

const gmail = vi.hoisted(() => ({ gmailProvider: vi.fn(() => ({ kind: 'gmail' })) }));
const gmailAuth = vi.hoisted(() => ({ refreshAccessToken: vi.fn(async () => 'access') }));
const imap = vi.hoisted(() => ({
  imapProvider: vi.fn((_open: () => object) => ({ kind: 'imap' })),
}));
const imapSession = vi.hoisted(() => ({ openImap: vi.fn((_acct: object) => ({})) }));
const sync = vi.hoisted(() => ({
  syncMailbox: vi.fn(async (_mb: object, _p: object, _s: object): Promise<object[]> => []),
}));
vi.mock('./gmail', () => gmail);
vi.mock('./gmailAuth', () => gmailAuth);
vi.mock('./imap', () => imap);
vi.mock('./imapSession', () => imapSession);
vi.mock('./sync', () => sync);
const storeMock = vi.hoisted(() => ({ store: true, updateMailbox: vi.fn(async () => {}) }));
vi.mock('./store', () => ({ makeStore: () => storeMock }));

import { connectMailbox } from './connect';
import { skipReason } from './busy';
import { ownerOf, syncAll, type SecretRow } from './handlers';
import { providerFor } from './providerFor';
import type { Client } from './store';

const google = { clientId: 'c', clientSecret: 's' };
const gmailSecret: SecretRow = {
  mailboxId: 'm1',
  owner: 'u::u',
  provider: 'GMAIL',
  refreshToken: 'rt',
};
const imapSecret: SecretRow = {
  mailboxId: 'm2',
  owner: 'u::u',
  provider: 'IMAP',
  imapHost: 'imap.mail.me.com',
  imapUser: 'me@icloud.com',
  imapPassword: 'app-pw',
};

function fakeClient(
  secrets: SecretRow[],
  mailboxes: Record<string, object | null>,
  existing: { id: string; address?: string; syncCursor?: string | null }[] = [],
) {
  const calls: string[] = [];
  const client = {
    models: {
      MailboxSecret: {
        list: async () => ({ data: secrets, nextToken: null }),
        listMailboxSecretByMailboxId: async () => ({
          data: secrets.map((s) => ({ ...s, id: 'sec' })),
        }),
        create: async (input: object) => {
          calls.push('secret.create');
          return { data: { ...input, id: 'sec' } };
        },
        update: async (input: object) => {
          calls.push('secret.update');
          return { data: { ...input } };
        },
      },
      Mailbox: {
        get: async ({ id }: { id: string }) => ({ data: mailboxes[id] ?? null }),
        listMailboxByOwner: async () => ({ data: existing }),
        create: async (input: object) => {
          calls.push('mailbox.create');
          return { data: { ...input, id: 'mb-new' } };
        },
        update: async (input: { id: string }) => {
          calls.push('mailbox.update');
          return { data: { ...input } };
        },
      },
    },
  };
  // A fake of the generated client: only the calls under test exist on it.
  return { client: client as never as Client, calls };
}

describe('providerFor / ownerOf', () => {
  it('builds Gmail from a refreshed token and IMAP from the stored account, else refuses', async () => {
    expect(await providerFor(gmailSecret, google)).toEqual({ kind: 'gmail' });
    expect(gmailAuth.refreshAccessToken).toHaveBeenCalledWith(google, 'rt');
    expect(await providerFor(imapSecret, google)).toEqual({ kind: 'imap' });
    const openCall = imap.imapProvider.mock.calls.at(0) as [() => object] | undefined;
    if (!openCall) throw new Error('imap provider never built');
    openCall[0]();
    expect(imapSession.openImap).toHaveBeenCalledWith({
      host: 'imap.mail.me.com',
      port: 993,
      username: 'me@icloud.com',
      password: 'app-pw',
    });
    await expect(
      providerFor({ mailboxId: 'x', owner: 'o', provider: 'GMAIL' }, google),
    ).rejects.toThrow('incomplete credentials');
    expect(ownerOf({ sub: 'abc', username: 'abc' })).toBe('abc::abc');
    const now = Date.parse('2026-01-01T00:10:00Z');
    expect(skipReason({ syncStatus: 'SYNCING', updatedAt: '2026-01-01T00:09:00Z' }, now)).toBe(
      'busy',
    );
    expect(skipReason({ syncStatus: 'CONNECTING', updatedAt: '2026-01-01T00:09:00Z' }, now)).toBe(
      'busy',
    );
    expect(
      skipReason({ syncStatus: 'SYNCING', updatedAt: '2026-01-01T00:04:00Z' }, now),
    ).toBeNull();
    expect(skipReason({ syncStatus: 'READY', updatedAt: '2026-01-01T00:09:59Z' }, now)).toBeNull();
    // A mailbox that failed waits half an hour before the next try; a stale failure is retried.
    expect(skipReason({ syncStatus: 'ERROR', updatedAt: '2026-01-01T00:00:00Z' }, now)).toBe(
      'failing',
    );
    expect(skipReason({ syncStatus: 'ERROR', updatedAt: '2025-12-31T23:39:00Z' }, now)).toBeNull();
  });
});

describe('syncAll', () => {
  beforeEach(() => sync.syncMailbox.mockReset());
  it('syncs each connected mailbox, skips demo/missing ones, and keeps going past a failure', async () => {
    const arrived = {
      id: 'n1',
      owner: 'u::u',
      fromName: 'Mom',
      subject: 'Hi',
      kept: true,
      read: false,
      receivedAt: 't',
    };
    sync.syncMailbox.mockRejectedValueOnce(new Error('token revoked')).mockResolvedValue([arrived]);
    const { client } = fakeClient(
      [
        gmailSecret,
        imapSecret,
        { ...gmailSecret, mailboxId: 'demo' },
        { ...gmailSecret, mailboxId: 'gone' },
        { ...imapSecret, mailboxId: 'busy' },
        { ...gmailSecret, mailboxId: 'broken' },
      ],
      {
        m1: { id: 'm1', provider: 'GMAIL', syncCursor: '9' },
        m2: { id: 'm2', provider: 'IMAP' },
        demo: { id: 'demo', provider: 'DEMO' },
        gone: null,
        busy: {
          id: 'busy',
          provider: 'IMAP',
          syncStatus: 'SYNCING',
          updatedAt: new Date().toISOString(),
        },
        broken: {
          id: 'broken',
          provider: 'GMAIL',
          syncStatus: 'ERROR',
          updatedAt: new Date().toISOString(),
        },
      },
    );
    const log: string[] = [];
    // What arrived comes back for the notifier; a failed mailbox adds nothing.
    expect(await syncAll(client, google, (s) => log.push(s))).toEqual([arrived]);
    expect(sync.syncMailbox).toHaveBeenCalledTimes(2);
    expect(sync.syncMailbox.mock.calls[0][0]).toEqual({
      id: 'm1',
      owner: 'u::u',
      provider: 'GMAIL',
      syncCursor: '9',
      knownSendersAt: null,
    });
    expect(log).toEqual([
      'sync failed m1: token revoked',
      'synced IMAP m2',
      'skipped busy IMAP busy',
      'skipped failing GMAIL broken',
    ]);
  });
});

describe('syncAll with credentials the provider refuses', () => {
  it('writes the failure on the mailbox, so the app shows it and the back-off applies', async () => {
    sync.syncMailbox.mockReset();
    storeMock.updateMailbox.mockClear();
    gmailAuth.refreshAccessToken.mockRejectedValueOnce(
      new Error(
        'Gmail 400: {"error":"invalid_grant","error_description":"Token has been expired"}',
      ),
    );
    const { client } = fakeClient([gmailSecret], {
      m1: { id: 'm1', provider: 'GMAIL', syncStatus: 'READY', syncCursor: '9' },
    });
    const log: string[] = [];
    expect(await syncAll(client, google, (s) => log.push(s))).toEqual([]);
    expect(sync.syncMailbox).not.toHaveBeenCalled();
    expect(storeMock.updateMailbox).toHaveBeenCalledWith('m1', {
      syncStatus: 'ERROR',
      syncError: 'Gmail 400: Token has been expired',
    });
    expect(log[0]).toMatch(/^sync failed m1: Gmail 400/);
  });
});

describe('connectMailbox', () => {
  it('creates the mailbox and its secret, runs the first sync, and returns the fresh row', async () => {
    const { client, calls } = fakeClient([], {
      'mb-new': { id: 'mb-new', provider: 'GMAIL', syncStatus: 'READY' },
    });
    const out = await connectMailbox(
      client,
      'u::u',
      { provider: 'GMAIL', address: 'a@b.c', displayName: 'a' },
      { refreshToken: 'rt' },
      google,
    );
    expect(calls).toEqual(['mailbox.create', 'secret.create']);
    expect(sync.syncMailbox).toHaveBeenCalledWith(
      { id: 'mb-new', owner: 'u::u', provider: 'GMAIL', syncCursor: null },
      { kind: 'gmail' },
      storeMock,
    );
    expect(out).toMatchObject({ id: 'mb-new', syncStatus: 'READY' });
  });

  it('reconnecting an address updates the same mailbox and its secret, keeping the cursor', async () => {
    const { client, calls } = fakeClient(
      [gmailSecret],
      { 'mb-old': { id: 'mb-old', provider: 'GMAIL', syncStatus: 'READY' } },
      [{ id: 'mb-old', address: 'a@b.c', syncCursor: 'h-9' }],
    );
    const out = await connectMailbox(
      client,
      'u::u',
      { provider: 'GMAIL', address: 'a@b.c', displayName: 'a' },
      { refreshToken: 'rt2' },
      google,
    );
    expect(calls).toEqual(['mailbox.update', 'secret.update']);
    expect(sync.syncMailbox).toHaveBeenCalledWith(
      { id: 'mb-old', owner: 'u::u', provider: 'GMAIL', syncCursor: 'h-9' },
      { kind: 'gmail' },
      storeMock,
    );
    expect(out).toMatchObject({ id: 'mb-old' });
  });
});
