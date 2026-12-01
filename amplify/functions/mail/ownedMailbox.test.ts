import { describe, it, expect, vi } from 'vitest';
import { ownedMailbox } from './ownedMailbox';

describe('ownedMailbox', () => {
  it('asks for the mailbox by id AND owner, and hands back what the filter found', async () => {
    const list = vi.fn(async () => ({ data: [{ id: 'mb', address: 'a@b.co' }] }));
    const client = { models: { Mailbox: { list } } };
    expect(await ownedMailbox(client, 'me', 'mb')).toEqual({ id: 'mb', address: 'a@b.co' });
    expect(list).toHaveBeenCalledWith({
      filter: { id: { eq: 'mb' }, owner: { eq: 'me' } },
      limit: 1,
    });
  });

  it('is null for a stranger (the filter matches nothing) and throws on a real error', async () => {
    const empty = { models: { Mailbox: { list: async () => ({ data: [] }) } } };
    expect(await ownedMailbox(empty, 'me', 'mb')).toBeNull();
    const broken = {
      models: { Mailbox: { list: async () => ({ data: [], errors: [{ message: 'denied' }] }) } },
    };
    await expect(ownedMailbox(broken, 'me', 'mb')).rejects.toThrow('denied');
  });
});
