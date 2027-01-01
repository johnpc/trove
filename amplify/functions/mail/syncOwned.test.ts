import { beforeEach, describe, expect, it, vi } from 'vitest';

const handlers = vi.hoisted(() => ({
  syncOne: vi.fn(async (_c: object, _g: object, secret: { mailboxId: string }, _log: object) => [
    { id: `fresh-${secret.mailboxId}` },
  ]),
}));
vi.mock('./handlers', () => handlers);

import { syncOwned } from './syncOwned';
import type { Client } from './store';

const google = { clientId: 'c', clientSecret: 's' };

function fakeClient(mine: { id: string }[], secrets: Record<string, object | undefined>) {
  const asked: string[] = [];
  const client = {
    models: {
      Mailbox: {
        listMailboxByOwner: async ({ owner }: { owner: string }) => {
          asked.push(owner);
          return { data: mine, nextToken: null };
        },
      },
      MailboxSecret: {
        listMailboxSecretByMailboxId: async ({ mailboxId }: { mailboxId: string }) => ({
          data: secrets[mailboxId] ? [secrets[mailboxId]] : [],
        }),
      },
    },
  } as never as Client;
  return { client, asked };
}

describe('syncOwned', () => {
  beforeEach(() => vi.clearAllMocks());

  it("syncs each of the caller's mailboxes that has credentials, in turn, and hands back what arrived", async () => {
    const { client, asked } = fakeClient([{ id: 'gmail' }, { id: 'demo' }, { id: 'imap' }], {
      gmail: { mailboxId: 'gmail', provider: 'GMAIL' },
      imap: { mailboxId: 'imap', provider: 'IMAP' },
    });
    const log = vi.fn();
    const fresh = await syncOwned(client, google, 'me::me', log);
    expect(asked).toEqual(['me::me']);
    expect(handlers.syncOne.mock.calls.map((c) => c[2].mailboxId)).toEqual(['gmail', 'imap']);
    expect(handlers.syncOne.mock.calls[0][3]).toBe(log);
    expect(fresh).toEqual([{ id: 'fresh-gmail' }, { id: 'fresh-imap' }]);
  });

  it('a person with no connected mailbox asks nothing of anyone', async () => {
    const { client } = fakeClient([{ id: 'demo' }], {});
    expect(await syncOwned(client, google, 'me::me')).toEqual([]);
    expect(handlers.syncOne).not.toHaveBeenCalled();
  });
});
