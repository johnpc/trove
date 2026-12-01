import { describe, expect, it, vi } from 'vitest';
import { attachmentUrl, type AttachmentClient } from './attachmentUrl';

const FILE = { name: 'deck (v2).pdf', size: 3, mime: 'application/pdf', part: 'A1' };
const reply = <T>(data: T) => Promise.resolve({ data });

function client(opts: { message?: object | null; secret?: object | null; owned?: boolean } = {}) {
  const message =
    opts.message === undefined
      ? {
          id: 'm1',
          mailboxId: 'mb1',
          externalId: 'ext-1',
          remoteArchived: true,
          remoteFolder: null,
          attachments: JSON.stringify([FILE]),
        }
      : opts.message;
  const secret =
    opts.secret === undefined ? { mailboxId: 'mb1', owner: 'me', provider: 'GMAIL' } : opts.secret;
  return {
    models: {
      Message: { get: () => reply(message) },
      Mailbox: {
        listMailboxByOwner: () => reply(opts.owned === false ? [] : [{ id: 'mb1' }]),
      },
      MailboxSecret: { listMailboxSecretByMailboxId: () => reply(secret ? [secret] : []) },
    },
  } as Partial<AttachmentClient> as AttachmentClient;
}

const deps = () => ({
  bytes: vi.fn(async () => Buffer.from('pdf')),
  park: vi.fn(async (key: string) => `https://s3/${key}`),
  sample: vi.fn(async () => 'data:sample'),
});

describe('attachmentUrl', () => {
  it('fetches the named file from where the provider has it and parks it under a safe key', async () => {
    const d = deps();
    const url = await attachmentUrl(client(), 'me', { messageId: 'm1', part: 'A1' }, d);
    expect(d.bytes).toHaveBeenCalledWith(
      expect.objectContaining({ provider: 'GMAIL' }),
      { externalId: 'ext-1', remoteArchived: true, remoteFolder: null },
      'A1',
    );
    expect(d.park).toHaveBeenCalledWith(
      'attachments/me/m1/A1/deck_v2_.pdf',
      FILE,
      Buffer.from('pdf'),
    );
    expect(url).toBe('https://s3/attachments/me/m1/A1/deck_v2_.pdf');
  });

  it('hands a demo mailbox the sample file', async () => {
    const d = deps();
    await expect(
      attachmentUrl(client({ secret: null }), 'me', { messageId: 'm1', part: 'A1' }, d),
    ).resolves.toBe('data:sample');
    expect(d.bytes).not.toHaveBeenCalled();
  });

  it('refuses a missing message, a stranger, an unknown part, and a row with no provider id', async () => {
    const args = { messageId: 'm1', part: 'A1' };
    await expect(attachmentUrl(client({ message: null }), 'me', args, deps())).rejects.toThrow(
      'Message not found',
    );
    await expect(attachmentUrl(client({ owned: false }), 'me', args, deps())).rejects.toThrow(
      'Message not found',
    );
    await expect(
      attachmentUrl(client(), 'me', { messageId: 'm1', part: 'nope' }, deps()),
    ).rejects.toThrow('not on this message');
    await expect(
      attachmentUrl(
        client({ message: { id: 'm1', mailboxId: 'mb1', attachments: JSON.stringify([FILE]) } }),
        'me',
        args,
        deps(),
      ),
    ).rejects.toThrow('Message not found');
  });
});
