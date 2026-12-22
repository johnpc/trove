import { describe, expect, it, vi } from 'vitest';
import { searchMail, type SearchClient } from './search';
import type { Collector, Hit } from './searchHits';

const reply = <T>(data: T) => Promise.resolve({ data });

function client(opts: { secrets?: Record<string, object>; failFolders?: boolean } = {}) {
  const secrets = opts.secrets ?? {
    gm: { mailboxId: 'gm', owner: 'me', provider: 'GMAIL', refreshToken: 'r' },
    ic: { mailboxId: 'ic', owner: 'me', provider: 'IMAP' },
  };
  return {
    models: {
      Mailbox: {
        listMailboxByOwner: () =>
          reply([{ id: 'gm' }, { id: 'ic' }, { id: 'demo' }]).then((r) => ({
            ...r,
            nextToken: null,
          })),
      },
      MailboxSecret: {
        listMailboxSecretByMailboxId: ({ mailboxId }: { mailboxId: string }) =>
          reply(secrets[mailboxId] ? [secrets[mailboxId]] : []),
      },
      Folder: {
        listFolderByMailboxId: ({ mailboxId }: { mailboxId: string }) => {
          if (opts.failFolders && mailboxId === 'ic') throw new Error('boom');
          return reply(
            mailboxId === 'ic' ? [{ externalId: 'Sent Messages' }, { externalId: 'Receipts' }] : [],
          );
        },
      },
      Message: {
        listMessageByExternalId: () => reply([]),
        get: ({ id }: { id: string }) =>
          reply({
            id,
            mailboxId: id.startsWith('g') ? 'gm' : 'ic',
            receivedAt: id.endsWith('old') ? '2020-01-01T00:00:00Z' : '2026-01-01T00:00:00Z',
          }),
      },
    },
  } as Partial<SearchClient> as SearchClient;
}

const hit = (id: string): Hit => ({
  externalId: id,
  load: async () => ({
    message: {
      externalId: id,
      fromName: 'Mom',
      fromAddress: 'Mom@family.demo',
      subject: id,
      snippet: '',
      body: '',
      bodyHtml: null,
      receivedAt: '2026-01-01T00:00:00Z',
      read: true,
      to: null,
      cc: null,
      messageId: null,
      threadId: null,
      references: null,
    },
    place: { archived: true, folder: null },
  }),
});

function deps(found: Record<string, string[]>) {
  const search = vi.fn(
    async (secret: { mailboxId: string }, _w: string[], _f: string[], collect: Collector) =>
      collect((found[secret.mailboxId] ?? []).map(hit)),
  );
  const importOne = vi.fn(async (_mb: object, m: { externalId: string }) => `${m.externalId}`);
  return {
    search,
    importOne,
    knownSenders: async () => new Set(['mom@family.demo']),
    log: vi.fn(),
  };
}

describe('searchMail', () => {
  it('searches every connected mailbox of the owner, imports the hits kept-by-known-sender, newest first', async () => {
    const d = deps({ gm: ['g-old', 'g2'], ic: ['i1'] });
    const rows = await searchMail(client(), 'me', { query: 'Grandma pie' }, d);
    expect(rows.map((r) => r.id)).toEqual(['g2', 'i1', 'g-old']);
    expect(d.search).toHaveBeenCalledTimes(2);
    expect(d.search.mock.calls[1][2]).toEqual(['Sent Messages', 'Receipts']);
    expect(d.search.mock.calls[0][1]).toEqual(['grandma', 'pie']);
    expect(d.importOne).toHaveBeenCalledWith(
      { id: 'gm', owner: 'me' },
      expect.anything(),
      { archived: true, folder: null },
      true,
    );
  });

  it('one mailbox only when asked, and nothing for blank words', async () => {
    const d = deps({ gm: ['g1'], ic: ['i1'] });
    const rows = await searchMail(client(), 'me', { query: 'pie', mailboxId: 'ic' }, d);
    expect(rows.map((r) => r.id)).toEqual(['i1']);
    expect(d.search).toHaveBeenCalledTimes(1);
    expect(await searchMail(client(), 'me', { query: '   ' }, d)).toEqual([]);
  });

  it('a mailbox that fails contributes nothing; the others still answer', async () => {
    const d = deps({ gm: ['g1'], ic: ['i1'] });
    const rows = await searchMail(client({ failFolders: true }), 'me', { query: 'pie' }, d);
    expect(rows.map((r) => r.id)).toEqual(['g1']);
    expect(d.log).toHaveBeenCalledWith(expect.stringContaining('search failed ic'));
  });
});
