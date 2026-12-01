import { describe, it, expect, vi } from 'vitest';
import { ownedMailbox } from './ownedMailbox';

describe('ownedMailbox', () => {
  it('queries the owner index and hands back the mailbox with that id', async () => {
    const list = vi.fn(async () => ({ data: [{ id: 'other' }, { id: 'mb', address: 'a@b.co' }] }));
    const client = { models: { Mailbox: { listMailboxByOwner: list } } };
    expect(await ownedMailbox(client, 'me', 'mb')).toEqual({ id: 'mb', address: 'a@b.co' });
    expect(list).toHaveBeenCalledWith({ owner: 'me' }, { limit: 100, nextToken: undefined });
  });

  it("walks every page; null when the id is not among the owner's mailboxes", async () => {
    let call = 0;
    const list = vi.fn(async () => {
      call += 1;
      return call === 1 ? { data: [{ id: 'a' }], nextToken: 't' } : { data: [{ id: 'mb' }] };
    });
    expect(
      await ownedMailbox({ models: { Mailbox: { listMailboxByOwner: list } } }, 'me', 'mb'),
    ).toEqual({
      id: 'mb',
    });
    expect(list).toHaveBeenCalledTimes(2);
    const none = {
      models: { Mailbox: { listMailboxByOwner: async () => ({ data: [{ id: 'a' }] }) } },
    };
    expect(await ownedMailbox(none, 'me', 'mb')).toBeNull();
  });

  it('throws on a real error instead of calling it not found', async () => {
    const broken = {
      models: {
        Mailbox: {
          listMailboxByOwner: async () => ({ data: [], errors: [{ message: 'denied' }] }),
        },
      },
    };
    await expect(ownedMailbox(broken, 'me', 'mb')).rejects.toThrow('denied');
  });
});
