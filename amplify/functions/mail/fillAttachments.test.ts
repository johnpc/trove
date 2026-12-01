import { describe, expect, it, vi } from 'vitest';
import { fillAttachments } from './fillAttachments';
import type { MailProvider, MailboxRow, MessageRow, Store } from './types';

const mailbox: MailboxRow = { id: 'mb', owner: 'u', provider: 'GMAIL', syncCursor: null };
const row = (id: string, over: Partial<MessageRow> = {}): MessageRow => ({
  id,
  externalId: `x-${id}`,
  archivedAt: null,
  remoteArchived: null,
  attachments: null,
  ...over,
});

describe('fillAttachments', () => {
  it('asks the provider about unlooked rows, inbox first, and stamps every one', async () => {
    const rows = [
      row('arch', { archivedAt: '2026-01-01T00:00:00Z', remoteArchived: true }),
      row('done', { attachments: '[]' }),
      row('a'),
      row('noext', { externalId: null }),
      row('b', { remoteFolder: 'Receipts' }),
    ];
    const set = vi.fn(async () => undefined);
    const store = {
      listMessages: async () => rows,
      setAttachments: set,
    } as Partial<Store> as Store;
    const attachmentsOf = vi.fn(async () => new Map([['x-a', '[{"name":"f"}]']]));
    const provider = { attachmentsOf } as Partial<MailProvider> as MailProvider;
    expect(await fillAttachments(mailbox, provider, store, 2)).toBe(2);
    expect(attachmentsOf).toHaveBeenCalledWith([
      { externalId: 'x-a', place: { archived: false, folder: null } },
      { externalId: 'x-b', place: { archived: false, folder: 'Receipts' } },
    ]);
    expect(set.mock.calls).toEqual([
      ['a', '[{"name":"f"}]'],
      ['b', '[]'],
    ]);
    // Next pass: the archived one is all that is left.
    attachmentsOf.mockClear();
    rows[2].attachments = '[{"name":"f"}]';
    rows[4].attachments = '[]';
    expect(await fillAttachments(mailbox, provider, store, 2)).toBe(1);
    expect(attachmentsOf).toHaveBeenCalledWith([
      { externalId: 'x-arch', place: { archived: true, folder: null } },
    ]);
  });

  it('does nothing — not even a provider call — when every row is stamped', async () => {
    const attachmentsOf = vi.fn();
    const store = { listMessages: async () => [row('done', { attachments: '[]' })] };
    expect(
      await fillAttachments(
        mailbox,
        { attachmentsOf } as Partial<MailProvider> as MailProvider,
        store as Partial<Store> as Store,
        40,
      ),
    ).toBe(0);
    expect(attachmentsOf).not.toHaveBeenCalled();
  });
});
