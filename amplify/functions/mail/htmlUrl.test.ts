import { describe, expect, it, vi } from 'vitest';
import { htmlUrl } from './htmlUrl';
import type { ProviderClient } from './ownedAtProvider';

const reply = <T>(data: T) => Promise.resolve({ data });

function client(opts: { secret?: object | null; owned?: boolean } = {}) {
  const secret =
    opts.secret === undefined ? { mailboxId: 'mb1', owner: 'me', provider: 'IMAP' } : opts.secret;
  return {
    models: {
      Message: {
        get: () =>
          reply({ id: 'm1', mailboxId: 'mb1', externalId: '<d@usps>', remoteArchived: false }),
      },
      Mailbox: {
        listMailboxByOwner: () => reply(opts.owned === false ? [] : [{ id: 'mb1' }]),
      },
      MailboxSecret: { listMailboxSecretByMailboxId: () => reply(secret ? [secret] : []) },
    },
  } as Partial<ProviderClient> as ProviderClient;
}

const deps = (html = '<p>scans</p>') => ({
  html: vi.fn(async () => html),
  park: vi.fn(async (key: string) => `https://s3/${key}`),
});

describe('htmlUrl', () => {
  it("fetches the caller's message HTML from the provider and parks it under their key", async () => {
    const d = deps();
    expect(await htmlUrl(client(), 'me', { messageId: 'm1' }, d)).toBe(
      'https://s3/attachments/me/m1/html/body.txt',
    );
    expect(d.html).toHaveBeenCalledWith(expect.objectContaining({ provider: 'IMAP' }), {
      externalId: '<d@usps>',
      remoteArchived: false,
      remoteFolder: null,
    });
  });

  it('never reads a mailbox the caller does not own (a guessed id)', async () => {
    const d = deps();
    await expect(htmlUrl(client({ owned: false }), 'me', { messageId: 'm1' }, d)).rejects.toThrow(
      'Message not found',
    );
    expect(d.html).not.toHaveBeenCalled();
  });

  it('a demo mailbox, or a message with no HTML after all, answers null', async () => {
    expect(await htmlUrl(client({ secret: null }), 'me', { messageId: 'm1' }, deps())).toBeNull();
    const empty = deps('');
    expect(await htmlUrl(client(), 'me', { messageId: 'm1' }, empty)).toBeNull();
    expect(empty.park).not.toHaveBeenCalled();
  });
});
