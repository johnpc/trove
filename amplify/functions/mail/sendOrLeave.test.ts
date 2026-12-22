import { describe, expect, it, vi } from 'vitest';
import { sendOrLeave, type SendOrLeaveClient } from './sendOrLeave';

const google = { clientId: 'c', clientSecret: 's' } as never;
function fakeClient() {
  return {
    models: {
      Mailbox: {
        listMailboxByOwner: async () => ({
          data: [{ id: 'mb', displayName: 'Me', address: 'me@x.io' }],
          nextToken: null,
        }),
      },
      MailboxSecret: {
        listMailboxSecretByMailboxId: async () => ({ data: [{ id: 's1', provider: 'IMAP' }] }),
      },
      Message: {
        get: async () => ({
          data: { id: 'm1', mailboxId: 'mb', unsubscribe: '<mailto:leave@l.example>' },
        }),
      },
    },
  } as never as SendOrLeaveClient;
}

describe('sendOrLeave', () => {
  it('unsubscribe(messageId) leaves the list through the mailbox sender', async () => {
    const send = vi.fn(async () => undefined);
    const deps = {
      senderFor: vi.fn(async () => ({ send })),
      post: vi.fn(),
      knownSenderAddresses: vi.fn(),
      upsertKnownSender: vi.fn(),
      attachment: vi.fn(),
      html: vi.fn(),
      search: vi.fn(),
    };
    expect(
      await sendOrLeave('unsubscribe', { messageId: 'm1' }, 'u', fakeClient(), google, deps),
    ).toBe('');
    expect(send).toHaveBeenCalledTimes(1);
    expect(deps.knownSenderAddresses).not.toHaveBeenCalled();
  });

  it('sendMail sends from the mailbox and remembers the recipient', async () => {
    const send = vi.fn(async () => undefined);
    const deps = {
      senderFor: vi.fn(async () => ({ send })),
      post: vi.fn(),
      knownSenderAddresses: vi.fn(async () => new Set<string>()),
      upsertKnownSender: vi.fn(async () => undefined),
      attachment: vi.fn(),
      html: vi.fn(),
      search: vi.fn(),
    };
    const args = { mailboxId: 'mb', to: 'ann@c.org', subject: 'hi', body: 'yo' };
    expect(await sendOrLeave('sendMail', args, 'u', fakeClient(), google, deps)).toBe(true);
    expect(send).toHaveBeenCalledTimes(1);
    expect(deps.upsertKnownSender).toHaveBeenCalledWith('u', 'ann@c.org', null);
  });

  it('attachmentUrl(messageId, part) is handed to the attachment job with the caller', async () => {
    const deps = {
      senderFor: vi.fn(),
      post: vi.fn(),
      knownSenderAddresses: vi.fn(),
      upsertKnownSender: vi.fn(),
      attachment: vi.fn(async () => 'https://link'),
      html: vi.fn(async () => 'https://html-link'),
      search: vi.fn(async () => [
        { id: 'm9', mailboxId: 'mb', receivedAt: '2026-01-01T00:00:00Z' },
      ]),
    };
    const args = { messageId: 'm1', part: 'A1' };
    expect(await sendOrLeave('attachmentUrl', args, 'u', fakeClient(), google, deps)).toBe(
      'https://link',
    );
    expect(deps.attachment).toHaveBeenCalledWith('u', 'm1', 'A1');
    expect(deps.senderFor).not.toHaveBeenCalled();
    expect(
      await sendOrLeave('messageHtmlUrl', { messageId: 'm2' }, 'u', fakeClient(), google, deps),
    ).toBe('https://html-link');
    expect(deps.html).toHaveBeenCalledWith('u', 'm2');
  });

  it('searchMail(query, mailboxId) runs the provider search for the caller', async () => {
    const deps = {
      senderFor: vi.fn(),
      post: vi.fn(),
      knownSenderAddresses: vi.fn(),
      upsertKnownSender: vi.fn(),
      attachment: vi.fn(),
      html: vi.fn(),
      search: vi.fn(async () => [
        { id: 'm9', mailboxId: 'mb', receivedAt: '2026-01-01T00:00:00Z' },
      ]),
    };
    const rows = await sendOrLeave(
      'searchMail',
      { query: 'grandma pie', mailboxId: 'mb' },
      'u',
      fakeClient(),
      google,
      deps,
    );
    expect(rows).toEqual([expect.objectContaining({ id: 'm9' })]);
    expect(deps.search).toHaveBeenCalledWith('u', 'grandma pie', 'mb');
    await sendOrLeave('searchMail', { query: 'x' }, 'u', fakeClient(), google, deps);
    expect(deps.search).toHaveBeenLastCalledWith('u', 'x', null);
  });
});
