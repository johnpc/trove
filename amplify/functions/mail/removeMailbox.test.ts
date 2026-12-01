import { describe, expect, it } from 'vitest';
import { removeMailbox, type RemoveClient } from './removeMailbox';

function fakeClient(owned: string[]) {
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
        listMailboxByOwner: async () => ({ data: owned.map((id) => ({ id })), nextToken: null }),
        ...del('mailbox'),
      },
      Message: { listMessageByMailboxId: page(['m1', 'm2']), ...del('message') },
      MessageBody: del('body'),
      Folder: { listFolderByMailboxId: page(['f1']), ...del('folder') },
      MailboxSecret: { listMailboxSecretByMailboxId: page(['s1']), ...del('secret') },
    },
  };
  return { client: client as never as RemoveClient, calls };
}

describe('removeMailbox', () => {
  it('deletes the mail, bodies, folders and secret, then the mailbox', async () => {
    const { client, calls } = fakeClient(['mb']);
    expect(await removeMailbox(client, 'u', 'mb')).toBe(true);
    expect(calls).toEqual([
      'message.delete m1',
      'body.delete m1',
      'message.delete m2',
      'body.delete m2',
      'folder.delete f1',
      'secret.delete s1',
      'mailbox.delete mb',
    ]);
  });

  it("refuses a mailbox that is not the caller's", async () => {
    const { client, calls } = fakeClient(['other']);
    await expect(removeMailbox(client, 'u', 'mb')).rejects.toThrow('Mailbox not found');
    expect(calls).toEqual([]);
  });
});
