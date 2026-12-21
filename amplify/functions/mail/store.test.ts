import { describe, it, expect } from 'vitest';
import { makeStore, type Client } from './store';

function fakeClient() {
  const calls: string[] = [];
  const pages = [
    {
      data: [
        { id: 'm1', externalId: 'x1', archivedAt: 't', remoteArchived: null },
        { id: 'm2', externalId: null },
      ],
      nextToken: 'n',
    },
    { data: [{ id: 'm3', externalId: 'x3', remoteArchived: true }], nextToken: null },
  ];
  let page = 0;
  const client = {
    models: {
      Message: {
        listMessageByMailboxId: async () => pages[page++] ?? { data: [], nextToken: null },
        create: async (input: object) => {
          calls.push(`message.create ${JSON.stringify(input)}`);
          return { errors: undefined, data: { id: 'new1' } };
        },
        delete: async (input: object) => {
          calls.push(`message.delete ${JSON.stringify(input)}`);
          return { errors: undefined };
        },
        update: async (input: object) => {
          calls.push(`message.update ${JSON.stringify(input)}`);
          return { errors: undefined };
        },
      },
      KnownSender: {
        listKnownSenderByOwner: async (key: { owner: string }) => {
          calls.push(`known.byOwner ${key.owner}`);
          return { data: [{ address: 'Mom@x.io' }], nextToken: null };
        },
        create: async (input: object) => {
          calls.push(`known.create ${JSON.stringify(input)}`);
          return { errors: undefined };
        },
      },
      MessageBody: {
        create: async (input: object) => {
          calls.push(`body.create ${JSON.stringify(input)}`);
          return { errors: undefined };
        },
        delete: async (input: object) => void calls.push(`body.delete ${JSON.stringify(input)}`),
        get: async () => ({ data: null }),
      },
      Mailbox: { update: async () => ({ errors: [{ message: 'nope' }] }) },
    },
  };
  return { client: client as never as Client, calls, reset: () => void (page = 0) };
}

describe('makeStore', () => {
  it('pages through messages and maps rows, dedupes external ids, lower-cases known senders', async () => {
    const { client, reset } = fakeClient();
    const store = makeStore(client);
    expect(await store.listMessages('mb')).toEqual([
      {
        id: 'm1',
        externalId: 'x1',
        archivedAt: 't',
        remoteArchived: null,
        read: null,
        remoteRead: null,
        folder: null,
        remoteFolder: null,
        kept: null,
        createdAt: null,
        attachments: null,
      },
      {
        id: 'm2',
        externalId: null,
        archivedAt: null,
        remoteArchived: null,
        read: null,
        remoteRead: null,
        folder: null,
        remoteFolder: null,
        kept: null,
        createdAt: null,
        attachments: null,
      },
      {
        id: 'm3',
        externalId: 'x3',
        archivedAt: null,
        remoteArchived: true,
        read: null,
        remoteRead: null,
        folder: null,
        remoteFolder: null,
        kept: null,
        createdAt: null,
        attachments: null,
      },
    ]);
    reset();
    expect([...(await store.existingExternalIds('mb'))]).toEqual(['x1', 'x3']);
    expect([...(await store.knownSenderAddresses('o'))]).toEqual(['mom@x.io']);
  });
  it('stamps the owner on writes, marks remote state, and surfaces update errors', async () => {
    const { client, calls } = fakeClient();
    const store = makeStore(client);
    const mailbox = { id: 'mb', owner: 'u::u', provider: 'GMAIL' as const, syncCursor: null };
    const m = {
      externalId: 'x',
      fromName: 'A',
      fromAddress: 'a@x.io',
      subject: 's',
      snippet: 'p',
      body: 'b',
      receivedAt: 't',
      read: true,
      messageId: null,
      bodyHtml: null,
      references: null,
      to: null,
      cc: null,
      threadId: null,
    };
    await store.createMessage(mailbox, m, true);
    await store.upsertKnownSender('u::u', 'a@x.io', null);
    await store.markRemote(['m1', 'm3'], true);
    await store.deleteMessages(['m9']);
    expect(calls[0]).toContain('"owner":"u::u"');
    expect(calls[0]).toContain('"kept":true');
    // The Message row carries no body; the body row follows it, same id.
    expect(calls[0]).toContain('"body":""');
    expect(calls[1]).toBe(
      'body.create {"id":"new1","owner":"u::u","body":"b","bodyHtml":null,"bodyHtmlPacked":null}',
    );
    expect(calls[2]).toContain('"address":"a@x.io"');
    expect(calls.slice(3)).toEqual([
      'message.update {"id":"m1","remoteArchived":true}',
      'message.update {"id":"m3","remoteArchived":true}',
      'message.delete {"id":"m9"}',
      'body.delete {"id":"m9"}',
    ]);
    await expect(store.updateMailbox('mb', { syncStatus: 'READY' })).rejects.toThrow('nope');
  });
});
