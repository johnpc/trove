import { describe, expect, it } from 'vitest';
import { deleteAccount, type DeleteAccountClient } from './deleteAccount';

function fakeClient(owned: string[], senders: string[]) {
  const calls: string[] = [];
  const page = (ids: string[]) => async () => ({
    data: ids.map((id) => ({ id })),
    nextToken: null,
  });
  const del = (name: string) => ({
    delete: async ({ id }: { id: string }) => {
      calls.push(`${name}.delete ${id}`);
      return { errors: undefined };
    },
  });
  const client = {
    models: {
      Mailbox: {
        listMailboxByOwner: async ({ owner }: { owner: string }) => ({
          data: owner === 'u' ? owned.map((id) => ({ id })) : [],
          nextToken: null,
        }),
        ...del('mailbox'),
      },
      Message: { listMessageByMailboxId: page(['m1']), ...del('message') },
      MessageBody: del('body'),
      Folder: { listFolderByMailboxId: page([]), ...del('folder') },
      MailboxSecret: { listMailboxSecretByMailboxId: page(['s1']), ...del('secret') },
      KnownSender: {
        list: async ({ filter }: { filter: { owner: { eq: string } } }) => {
          calls.push(`known.list ${filter.owner.eq}`);
          return { data: senders.map((id) => ({ id })), nextToken: null };
        },
        ...del('known'),
      },
      PushDevice: {
        list: async ({ filter }: { filter: { owner: { eq: string } } }) => {
          calls.push(`device.list ${filter.owner.eq}`);
          return { data: filter.owner.eq === 'u' ? [{ id: 'phone' }] : [], nextToken: null };
        },
        ...del('device'),
      },
    },
  };
  return { client: client as never as DeleteAccountClient, calls };
}

describe('deleteAccount', () => {
  it('removes every mailbox the caller owns, then their known senders and their phones', async () => {
    const { client, calls } = fakeClient(['a', 'b'], ['k1']);
    expect(await deleteAccount(client, 'u')).toBe(true);
    expect(calls).toEqual([
      'message.delete m1',
      'body.delete m1',
      'secret.delete s1',
      'mailbox.delete a',
      'message.delete m1',
      'body.delete m1',
      'secret.delete s1',
      'mailbox.delete b',
      'known.list u',
      'known.delete k1',
      // A deleted account's phones must stop being told about its mail.
      'device.list u',
      'device.delete phone',
    ]);
  });

  it('with nothing connected, only the known senders and phones are looked at', async () => {
    const { client, calls } = fakeClient([], []);
    expect(await deleteAccount(client, 'nobody')).toBe(true);
    expect(calls).toEqual(['known.list nobody', 'device.list nobody']);
  });
});
