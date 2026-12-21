import { describe, it, expect } from 'vitest';
import { cachedStore } from './cachedStore';
import type { FolderRow } from './places';
import type { MessageRow, Store } from './types';

const row = (id: string, externalId: string | null): MessageRow => ({
  id,
  externalId,
  archivedAt: null,
  remoteArchived: null,
});
const folder: FolderRow = {
  id: 'f1',
  externalId: 'Receipts',
  name: 'Receipts',
  syncCursor: null,
  lastPulledAt: null,
};

function counting() {
  const reads = { messages: 0, folders: 0 };
  const noop = async () => {};
  const store = {
    reads,
    listMessages: async () => {
      reads.messages += 1;
      return [row('a', 'x1'), row('b', null), row('c', 'x3')];
    },
    existingExternalIds: async () => {
      throw new Error('the cache derives these from the rows');
    },
    folderRows: async () => {
      reads.folders += 1;
      return [folder];
    },
    knownSenderAddresses: async () => new Set<string>(),
    createMessage: async () => 'new',
    upsertKnownSender: noop,
    markRemote: noop,
    markRemoteRead: noop,
    setRead: noop,
    markRemoteFolder: noop,
    updateFolderCursor: noop,
    touchFolder: noop,
    mergeInto: noop,
    unfile: noop,
    replaceFolders: noop,
    deleteMessages: noop,
    splitBodies: async () => 0,
    setAttachments: noop,
    updateMailbox: noop,
  } satisfies Store & { reads: typeof reads };
  return store;
}

describe('cachedStore', () => {
  it('reads the rows once for every ask of the pass, and derives the external ids from them', async () => {
    const raw = counting();
    const store = cachedStore(raw);
    expect(await store.listMessages('mb')).toHaveLength(3);
    expect(await store.existingExternalIds('mb')).toEqual(new Set(['x1', 'x3']));
    await store.listMessages('mb');
    await store.folderRows('mb');
    await store.folderRows('mb');
    expect(raw.reads).toEqual({ messages: 1, folders: 1 });
  });

  it('forgets rows after a message write and folders after a folder write, never the other', async () => {
    const raw = counting();
    const store = cachedStore(raw);
    await store.listMessages('mb');
    await store.folderRows('mb');
    await store.updateFolderCursor('f1', 'c1', 't');
    await store.listMessages('mb');
    await store.folderRows('mb');
    expect(raw.reads).toEqual({ messages: 1, folders: 2 });
    await store.markRemote(['a'], true);
    await store.listMessages('mb');
    await store.folderRows('mb');
    expect(raw.reads).toEqual({ messages: 2, folders: 2 });
    // Dropping a folder sends its mail home: both answers are stale.
    await store.replaceFolders({ id: 'mb', owner: 'o', provider: 'GMAIL', syncCursor: null }, []);
    await store.existingExternalIds('mb');
    await store.folderRows('mb');
    expect(raw.reads).toEqual({ messages: 3, folders: 3 });
  });

  it('a mailbox or known-sender write leaves both answers in place', async () => {
    const raw = counting();
    const store = cachedStore(raw);
    await store.listMessages('mb');
    await store.folderRows('mb');
    await store.updateMailbox('mb', { syncStatus: 'READY' });
    await store.upsertKnownSender('o', 'a@x.io', null);
    await store.listMessages('mb');
    await store.folderRows('mb');
    expect(raw.reads).toEqual({ messages: 1, folders: 1 });
  });
});
