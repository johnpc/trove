import { describe, expect, it, vi } from 'vitest';
import { parseListUnsubscribe, unsubscribeFrom, type UnsubscribeClient } from './unsubscribe';

const client = (row: object | null): UnsubscribeClient =>
  ({
    models: {
      Message: { get: async () => ({ data: row }) },
      Mailbox: {
        listMailboxByOwner: async () => ({
          data: [{ id: 'mb', displayName: 'Me', address: 'me@x.io' }],
          nextToken: null,
        }),
      },
    },
  }) as never as UnsubscribeClient;

describe('parseListUnsubscribe', () => {
  it('reads mailto (with its subject) and https entries, and the one-click flag', () => {
    const list = parseListUnsubscribe(
      '<mailto:leave@list.example?subject=unsubscribe%20me>, <https://list.example/u/abc>',
      'List-Unsubscribe=One-Click',
    );
    expect(list).toEqual({
      mailto: { address: 'leave@list.example', subject: 'unsubscribe me' },
      https: 'https://list.example/u/abc',
      oneClick: true,
    });
    expect(parseListUnsubscribe('<mailto:leave@list.example>', null).mailto?.subject).toBe(
      'Unsubscribe',
    );
    expect(parseListUnsubscribe(null, null)).toEqual({
      mailto: null,
      https: null,
      oneClick: false,
    });
    // One-click means nothing without an https target.
    expect(parseListUnsubscribe('<mailto:a@b.c>', 'List-Unsubscribe=One-Click').oneClick).toBe(
      false,
    );
  });
});

describe('unsubscribeFrom', () => {
  const row = (unsubscribe: string, unsubscribePost: string | null = null) => ({
    id: 'm1',
    mailboxId: 'mb',
    unsubscribe,
    unsubscribePost,
  });

  it('POSTs a one-click list and says it is done', async () => {
    const post = vi.fn(async () => undefined);
    const sender = vi.fn();
    const out = await unsubscribeFrom(
      client(row('<https://l.example/u/1>, <mailto:x@l.example>', 'List-Unsubscribe=One-Click')),
      'u',
      'm1',
      { post, sender },
    );
    expect(out).toBe('');
    expect(post).toHaveBeenCalledWith('https://l.example/u/1');
    expect(sender).not.toHaveBeenCalled();
  });

  it('else sends the unsubscribe email from the mailbox', async () => {
    type Sent = { to: { address: string }[]; subject: string; from: { address: string } };
    const send = vi.fn<(msg: Sent, raw: Buffer) => Promise<void>>(async () => undefined);
    const out = await unsubscribeFrom(
      client(row('<mailto:leave@l.example?subject=bye>')),
      'u',
      'm1',
      {
        post: vi.fn(),
        sender: async () => ({ send }),
      },
    );
    expect(out).toBe('');
    expect(send).toHaveBeenCalledTimes(1);
    const msg = send.mock.calls[0][0];
    expect(msg.to[0].address).toBe('leave@l.example');
    expect(msg.subject).toBe('bye');
    expect(msg.from.address).toBe('me@x.io');
  });

  it('else hands back the page to open; nothing at all is an error', async () => {
    expect(
      await unsubscribeFrom(client(row('<https://l.example/u/2>')), 'u', 'm1', {
        post: vi.fn(),
        sender: vi.fn(),
      }),
    ).toBe('https://l.example/u/2');
    await expect(
      unsubscribeFrom(client(row('')), 'u', 'm1', { post: vi.fn(), sender: vi.fn() }),
    ).rejects.toThrow('no unsubscribe link');
    await expect(
      unsubscribeFrom(client(null), 'u', 'm1', { post: vi.fn(), sender: vi.fn() }),
    ).rejects.toThrow('Message not found');
  });
});
