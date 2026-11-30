import { describe, it, expect, vi, beforeEach } from 'vitest';

const models = vi.hoisted(() => ({ Folder: { list: vi.fn() }, Message: { list: vi.fn() } }));
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { models },
}));

import { foldersOf, listFiled, listFolders } from './folderApi';

describe('folderApi', () => {
  beforeEach(() => vi.clearAllMocks());

  it('lists folders alphabetically and picks one mailbox out of them', async () => {
    const rows = [
      { id: '2', mailboxId: 'b', externalId: 'T', name: 'Travel' },
      { id: '1', mailboxId: 'a', externalId: 'R', name: 'Receipts' },
    ];
    models.Folder.list.mockResolvedValue({ data: rows });
    const all = await listFolders();
    expect(all.map((f) => f.name)).toEqual(['Receipts', 'Travel']);
    expect(foldersOf(all, 'a').map((f) => f.name)).toEqual(['Receipts']);
    expect(foldersOf(undefined, 'a')).toEqual([]);
  });

  it('asks for exactly what is filed under one folder of one mailbox', async () => {
    models.Message.list.mockResolvedValue({ data: [], nextToken: null });
    await listFiled('mb', 'Receipts');
    expect(models.Message.list.mock.calls[0][0].filter).toEqual({
      mailboxId: { eq: 'mb' },
      folder: { eq: 'Receipts' },
    });
  });
});
