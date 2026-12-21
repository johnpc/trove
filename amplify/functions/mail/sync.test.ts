import { describe, it, expect, vi } from 'vitest';
import { pushDecisions, syncMailbox } from './sync';
import { plainError } from './plainError';
import { RateLimited } from './gmailTypes';
import type { FolderRow } from './places';
import type { MailProvider, MailboxRow, MessageRow, Store } from './types';

const mailbox: MailboxRow = {
  id: 'mb',
  owner: 'u::u',
  provider: 'GMAIL',
  syncCursor: null,
  knownSendersAt: null,
};
const incoming = (externalId: string, fromAddress: string) => ({
  externalId,
  fromName: 'x',
  fromAddress,
  subject: 's',
  snippet: 'p',
  body: 'b',
  receivedAt: '2026-01-01T00:00:00Z',
  read: false,
  messageId: null,
  bodyHtml: null,
  references: null,
  to: null,
  cc: null,
  threadId: null,
});

const NO_FOLDERS: FolderRow[] = [];

function fakeStore(
  rows: MessageRow[] = [],
  known: string[] = [],
  existing: string[] = [],
  folders: FolderRow[] = NO_FOLDERS,
): Store & { calls: string[] } {
  const calls: string[] = [];
  // `existing` are messages already pulled and fully in sync with the provider:
  // the real store answers both reads from the same table, and so does this.
  const synced = (externalId: string): MessageRow => ({
    id: `row-${externalId}`,
    externalId,
    archivedAt: null,
    remoteArchived: false,
    read: false,
    remoteRead: false,
    attachments: '[]',
  });
  const all = [...rows, ...existing.map(synced)];
  return {
    calls,
    listMessages: async () => all,
    existingExternalIds: async () => new Set(existing),
    knownSenderAddresses: async () => new Set(known),
    createMessage: async (_mb, m, kept) => {
      calls.push(`create ${m.externalId} kept=${kept}${m.folder ? ` folder=${m.folder}` : ''}`);
      return `id-${m.externalId}`;
    },
    upsertKnownSender: async (_o, address) => void calls.push(`known ${address}`),
    markRemote: async (ids, remote) => void calls.push(`remote ${ids.join(',')}=${remote}`),
    markRemoteRead: async (ids, read) => void calls.push(`remoteRead ${ids.join(',')}=${read}`),
    markRemoteFolder: async (ids, folder) =>
      void calls.push(`remoteFolder ${ids.join(',')}=${folder ?? 'inbox'}`),
    unfile: async (ids) => void calls.push(`unfile ${ids.join(',')}`),
    setRead: async (ids, read) => void calls.push(`setRead ${ids.join(',')}=${read}`),
    folderRows: async () => folders,
    updateFolderCursor: async (id, cursor) => void calls.push(`folderCursor ${id}=${cursor}`),
    touchFolder: async (id) => void calls.push(`folderTouch ${id}`),
    mergeInto: async (id, patch) => void calls.push(`merge ${id} ${JSON.stringify(patch)}`),
    replaceFolders: async (_mb, folders) =>
      void calls.push(`folders ${folders.map((f) => f.id).join(',')}`),
    deleteMessages: async (ids) => void calls.push(`delete ${ids.join(',')}`),
    splitBodies: async () => 0,
    setAttachments: async (id, text) => void calls.push(`attachments ${id}=${text}`),
    updateMailbox: async (_id, patch) =>
      void calls.push(
        `mailbox ${patch.syncStatus}${patch.syncCursor ? ' cursor=' + patch.syncCursor : ''}${patch.syncError ? ' err=' + patch.syncError : ''}`,
      ),
  };
}
const provider = (over: Partial<MailProvider> = {}): MailProvider => ({
  pullInbox: async () => ({
    messages: [incoming('a', 'mom@x.io'), incoming('b', 'shop@x.io'), incoming('c', 'dup@x.io')],
    cursor: 'h2',
  }),
  sentRecipients: async () => [
    { address: 'mom@x.io', name: 'Mom' },
    { address: 'old@x.io', name: null },
  ],
  archive: vi.fn(async () => {}),
  restore: vi.fn(async () => {}),
  markRead: vi.fn(async () => {}),
  folders: async () => [{ id: 'Receipts', name: 'Receipts' }],
  move: vi.fn(async () => {}),
  inboxReadStates: async () => new Map(),
  pullFolder: async () => ({ messages: [], cursor: 'f1' }),
  countBefore: async () => 0,
  archiveBefore: async () => 0,
  attachmentsOf: async () => new Map(),
  ...over,
});

describe('syncMailbox', () => {
  it('learns new senders, keeps mail from them, skips what it already has, and records the cursor', async () => {
    const store = fakeStore([], ['old@x.io'], ['c']);
    await syncMailbox(mailbox, provider(), store);
    expect(store.calls).toEqual([
      'mailbox SYNCING',
      'known mom@x.io',
      'mailbox SYNCING',
      'folders Receipts',
      'create a kept=true',
      'create b kept=false',
      'mailbox SYNCING cursor=h2',
      'mailbox READY cursor=h2',
    ]);
  });
  it("hands back what arrived for the notifier, but never a mailbox's first import", async () => {
    const fresh = await syncMailbox(
      { ...mailbox, syncCursor: 'h1' },
      provider(),
      fakeStore([], ['old@x.io'], ['c']),
    );
    expect(fresh.map((m) => [m.id, m.kept, m.owner])).toEqual([
      ['id-a', true, mailbox.owner],
      ['id-b', false, mailbox.owner],
    ]);
    // No cursor yet: this pull is what was already there, not news.
    expect(
      await syncMailbox(
        { ...mailbox, syncCursor: null },
        provider(),
        fakeStore([], ['old@x.io'], ['c']),
      ),
    ).toEqual([]);
  });

  it('records the error on the mailbox and rethrows', async () => {
    const store = fakeStore();
    await expect(
      syncMailbox(
        mailbox,
        provider({
          pullInbox: async () => {
            throw new Error('token revoked');
          },
        }),
        store,
      ),
    ).rejects.toThrow('token revoked');
    expect(store.calls.at(-1)).toBe('mailbox ERROR err=token revoked');
  });
});

describe('pushDecisions', () => {
  it('archives what the user archived, restores what they undid, and skips rows already in sync or without an id', async () => {
    const rows: MessageRow[] = [
      { id: '1', externalId: 'x1', archivedAt: 't', remoteArchived: null },
      { id: '2', externalId: 'x2', archivedAt: 't', remoteArchived: true },
      { id: '3', externalId: 'x3', archivedAt: null, remoteArchived: true },
      { id: '4', externalId: null, archivedAt: 't', remoteArchived: null },
    ];
    const p = provider();
    const store = fakeStore(rows);
    await pushDecisions(mailbox, p, store);
    expect(p.archive).toHaveBeenCalledWith(['x1']);
    expect(p.restore).toHaveBeenCalledWith(['x3']);
    expect(store.calls).toEqual(['remote 1=true', 'remote 3=false']);
  });
});

describe('pushDecisions · read state', () => {
  it('pushes read and unread changes once, grouped, and skips rows never synced', async () => {
    const store = fakeStore([
      {
        id: '1',
        externalId: 'x1',
        archivedAt: null,
        remoteArchived: false,
        read: true,
        remoteRead: false,
      },
      {
        id: '2',
        externalId: 'x2',
        archivedAt: null,
        remoteArchived: false,
        read: true,
        remoteRead: false,
      },
      {
        id: '3',
        externalId: 'x3',
        archivedAt: null,
        remoteArchived: false,
        read: false,
        remoteRead: true,
      },
      {
        id: '4',
        externalId: 'x4',
        archivedAt: null,
        remoteArchived: false,
        read: true,
        remoteRead: true,
      },
      {
        id: '5',
        externalId: 'x5',
        archivedAt: null,
        remoteArchived: false,
        read: true,
        remoteRead: null,
      },
      {
        id: '6',
        externalId: null,
        archivedAt: null,
        remoteArchived: null,
        read: false,
        remoteRead: true,
      },
    ]);
    const p = provider();
    await pushDecisions(mailbox, p, store);
    const inbox = { archived: false, folder: null };
    expect(p.markRead).toHaveBeenCalledWith(['x1', 'x2'], true, inbox);
    expect(p.markRead).toHaveBeenCalledWith(['x3'], false, inbox);
    expect(p.markRead).toHaveBeenCalledTimes(2);
    // Row 5 predates remoteRead: stamped with what it had, never pushed.
    expect(store.calls).toEqual(['remoteRead 5=true', 'remoteRead 1,2=true', 'remoteRead 3=false']);
  });

  it('pushes read before the archive move, naming where the provider still has it', async () => {
    const store = fakeStore([
      {
        id: '1',
        externalId: 'x1',
        archivedAt: 't',
        remoteArchived: false,
        read: true,
        remoteRead: false,
      },
      {
        id: '2',
        externalId: 'x2',
        archivedAt: 't',
        remoteArchived: true,
        read: true,
        remoteRead: false,
        remoteFolder: null,
      },
    ]);
    const order: string[] = [];
    const p = provider({
      markRead: vi.fn(
        async (ids, _read, where) => void order.push(`read ${ids} ${where.archived}`),
      ),
      archive: vi.fn(async (ids) => void order.push(`archive ${ids}`)),
    });
    await pushDecisions(mailbox, p, store);
    expect(order).toEqual(['read x1 false', 'read x2 true', 'archive x1']);
  });

  it('one message too large for the table is stored trimmed instead of wedging the sync', async () => {
    const store = fakeStore([], [], []);
    let first = true;
    store.createMessage = async (_mb, m) => {
      if (first && m.bodyHtml) {
        first = false;
        throw new Error('Item size has exceeded the maximum allowed size');
      }
      store.calls.push(`create ${m.externalId} html=${m.bodyHtml !== null}`);
      return `id-${m.externalId}`;
    };
    const p = provider({
      pullInbox: async () => ({
        messages: [{ ...incoming('big', 'x@x.io'), bodyHtml: '<p>huge</p>' }],
        cursor: 'h3',
      }),
    });
    await syncMailbox(mailbox, p, store);
    expect(store.calls).toContain('create big html=false');
    expect(store.calls).toContain('mailbox READY cursor=h3');
  });
});

describe('pushDecisions · read state from the provider', () => {
  const base = { archivedAt: null, remoteArchived: false, folder: null, remoteFolder: null };
  it('takes what the provider shows where nothing of ours is pending; our pending change wins', async () => {
    const rows: MessageRow[] = [
      { ...base, id: '1', externalId: 'a', read: false, remoteRead: false }, // read in Gmail since
      { ...base, id: '2', externalId: 'b', read: true, remoteRead: true }, // marked unread in Gmail
      { ...base, id: '3', externalId: 'c', read: false, remoteRead: true }, // we marked unread: ours
      { ...base, id: '4', externalId: 'd', read: true, remoteRead: true }, // agrees
      { ...base, id: '5', externalId: 'e', read: false, remoteRead: false, archivedAt: 't' },
      { ...base, id: '6', externalId: 'f', read: false, remoteRead: false, folder: 'Receipts' },
      { ...base, id: '7', externalId: 'g', read: false, remoteRead: false }, // not in inbox there
    ];
    const store = fakeStore(rows);
    const p = provider({
      inboxReadStates: async () =>
        new Map([
          ['a', true],
          ['b', false],
          ['c', true],
          ['d', true],
          ['e', true],
          ['f', true],
        ]),
    });
    await pushDecisions(mailbox, p, store);
    expect(store.calls.filter((c) => c.startsWith('setRead'))).toEqual([
      'setRead 1=true',
      'setRead 2=false',
    ]);
    // Row 3's own "mark unread" was pushed, not overwritten.
    expect(p.markRead).toHaveBeenCalledWith(['c'], false, { archived: false, folder: null });
  });

  it('asks the provider nothing when no inbox row is listening', async () => {
    const spy = vi.fn(async () => new Map<string, boolean>());
    const store = fakeStore([{ ...base, id: '1', externalId: 'a', read: true, remoteRead: false }]);
    await pushDecisions(mailbox, provider({ inboxReadStates: spy }), store);
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('pushDecisions · folders', () => {
  const base = { archivedAt: null, remoteArchived: false, read: true, remoteRead: true };
  it('moves filed rows once per (from → to) pair and records where they went', async () => {
    const rows: MessageRow[] = [
      { ...base, id: '1', externalId: 'a', folder: 'Receipts', remoteFolder: null },
      { ...base, id: '2', externalId: 'b', folder: 'Receipts', remoteFolder: null },
      { ...base, id: '3', externalId: 'c', folder: null, remoteFolder: 'Travel' },
      { ...base, id: '4', externalId: 'd', folder: 'Travel', remoteFolder: 'Travel' },
      { ...base, id: '5', externalId: 'e', folder: 'Travel', remoteFolder: null, archivedAt: 't' },
    ];
    const store = fakeStore(rows);
    const p = provider();
    await pushDecisions(mailbox, p, store);
    expect(p.move).toHaveBeenCalledTimes(2);
    expect(p.move).toHaveBeenCalledWith(['a', 'b'], null, 'Receipts');
    expect(p.move).toHaveBeenCalledWith(['c'], 'Travel', null);
    expect(store.calls).toContain('remoteFolder 1,2=Receipts');
    expect(store.calls).toContain('remoteFolder 3=inbox');
  });

  it('a move the provider refuses sends the rows home instead of failing the sync', async () => {
    const rows: MessageRow[] = [
      { ...base, id: '1', externalId: 'a', folder: 'Gone', remoteFolder: null },
      { ...base, id: '2', externalId: 'b', folder: null, remoteFolder: 'Travel' },
    ];
    const store = fakeStore(rows);
    const p = provider({
      move: vi.fn(async (_ids, _from, to) => {
        if (to === 'Gone') throw new Error('Gmail 400: label not found');
      }),
    });
    await pushDecisions(mailbox, p, store);
    expect(store.calls).toContain('unfile 1');
    expect(store.calls).toContain('remoteFolder 2=inbox');
    expect(store.calls).not.toContain('remoteFolder 1=Gone');
  });

  it('a sync refreshes the mailbox folders from the provider', async () => {
    const store = fakeStore([], [], ['a', 'b', 'c']);
    await syncMailbox(mailbox, provider(), store);
    expect(store.calls).toContain('folders Receipts');
  });
});

describe('syncMailbox · known senders', () => {
  it('reads the Sent folder at most once an hour', async () => {
    const sent = vi.fn(async () => [{ address: 'new@x.io', name: null }]);
    const recent = { ...mailbox, knownSendersAt: '2026-11-30T11:30:00Z' };
    const store = fakeStore([], [], ['a', 'b', 'c']);
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-30T12:00:00Z'));
    try {
      await syncMailbox(recent, provider({ sentRecipients: sent }), store);
      expect(sent).not.toHaveBeenCalled();
      const stale = { ...mailbox, knownSendersAt: '2026-11-30T10:00:00Z' };
      await syncMailbox(stale, provider({ sentRecipients: sent }), store);
      expect(sent).toHaveBeenCalledTimes(1);
      expect(store.calls).toContain('known new@x.io');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('syncMailbox · mail filed by the provider', () => {
  it('a provider out of budget ends the folder pass, leaving the mailbox healthy', async () => {
    const store = fakeStore(
      [],
      [],
      [],
      [
        {
          id: 'f-1',
          externalId: 'Receipts',
          name: 'Receipts',
          syncCursor: null,
          lastPulledAt: null,
        },
      ],
    );
    const p = provider({
      pullInbox: async () => ({ messages: [], cursor: 'h9' }),
      pullFolder: async () => {
        throw new RateLimited('Gmail 403: Quota exceeded');
      },
    });
    await syncMailbox(mailbox, p, store, () => undefined);
    expect(store.calls).not.toContain('folderCursor f-1=u3');
    expect(store.calls).toContain('mailbox READY cursor=h9');
  });

  it('a folder that fails keeps its cursor, and the next run reaches the one behind it', async () => {
    const folders = [
      { id: 'f-1', externalId: 'Bad', name: 'Bad', syncCursor: null, lastPulledAt: null },
      { id: 'f-2', externalId: 'Good', name: 'Good', syncCursor: null, lastPulledAt: null },
    ];
    const p = provider({
      pullInbox: async () => ({ messages: [], cursor: 'h9' }),
      pullFolder: async (folder) => {
        if (folder === 'Bad') throw new Error('folder gone');
        return { messages: [], cursor: 'u2' };
      },
    });
    const first = fakeStore([], [], [], folders);
    await syncMailbox(mailbox, p, first, () => undefined);
    expect(first.calls).not.toContain('folderCursor f-1=u2');
    // It had its turn: stamped, so it no longer counts as the most due one.
    expect(first.calls).toContain('folderTouch f-1');
    expect(first.calls).toContain('mailbox READY cursor=h9');
    // Next tick, with that stamp recorded: the folder behind it comes up.
    const second = fakeStore(
      [],
      [],
      [],
      [{ ...folders[0], lastPulledAt: '2026-11-30T01:00:00Z' }, folders[1]],
    );
    await syncMailbox(mailbox, p, second, () => undefined);
    expect(second.calls).toContain('folderCursor f-2=u2');
  });

  it('the inbox cursor is saved before any folder is touched', async () => {
    const order: string[] = [];
    const store = fakeStore(
      [],
      [],
      [],
      [
        {
          id: 'f-1',
          externalId: 'Receipts',
          name: 'Receipts',
          syncCursor: null,
          lastPulledAt: null,
        },
      ],
    );
    const base = store.updateMailbox;
    store.updateMailbox = async (id, patch) => {
      if (patch.syncCursor) order.push('cursor');
      return base(id, patch);
    };
    const p = provider({
      pullInbox: async () => ({ messages: [], cursor: 'h9' }),
      pullFolder: async () => {
        order.push('folder');
        return { messages: [], cursor: 'u1' };
      },
    });
    await syncMailbox(mailbox, p, store);
    // Saved, then folders, then the closing READY write (which carries it again).
    expect(order).toEqual(['cursor', 'folder', 'cursor']);
  });

  it('pulls each folder on its own cursor and stores what it finds already filed', async () => {
    const store = fakeStore(
      [],
      [],
      [],
      [
        {
          id: 'f-1',
          externalId: 'Receipts',
          name: 'Receipts',
          syncCursor: null,
          lastPulledAt: null,
        },
        {
          id: 'f-2',
          externalId: 'Travel',
          name: 'Travel',
          syncCursor: 'u7',
          lastPulledAt: '2026-11-30T00:00:00Z',
        },
      ],
    );
    const asked: [string, string | null][] = [];
    const p = provider({
      pullInbox: async () => ({ messages: [], cursor: 'h9' }),
      pullFolder: async (folder, cursor) => {
        asked.push([folder, cursor]);
        return folder === 'Receipts'
          ? { messages: [incoming('r1', 'shop@x.io')], cursor: 'u3' }
          : { messages: [], cursor: 'u7' };
      },
    });
    await syncMailbox(mailbox, p, store);
    // One folder a run, never-pulled first: Travel waits for the next tick.
    expect(asked).toEqual([['Receipts', null]]);
    expect(store.calls).toContain('create r1 kept=false folder=Receipts');
    expect(store.calls).toContain('folderCursor f-1=u3');
    expect(store.calls).not.toContain('folderCursor f-2=u7');
  });

  it('a tick with nothing new reads the rows once and saves no cursor', async () => {
    const store = fakeStore([], [], ['a', 'b']);
    let reads = 0;
    const base = store.listMessages;
    store.listMessages = async (id) => {
      reads += 1;
      return base(id);
    };
    const p = provider({ pullInbox: async () => ({ messages: [], cursor: 'h1' }) });
    await syncMailbox({ ...mailbox, syncCursor: 'h1' }, p, store);
    expect(reads).toBe(1);
    expect(store.calls.filter((c) => c.startsWith('mailbox'))).toEqual([
      'mailbox SYNCING',
      'mailbox SYNCING',
      'mailbox READY cursor=h1',
    ]);
  });

  it('plainError keeps the one line of a provider JSON error', () => {
    expect(
      plainError(
        'Gmail 400: {\n  "error": {\n    "code": 400,\n    "message": "Mail service not enabled",\n "errors": [{"message": "Mail service not enabled"}]}}',
      ),
    ).toBe('Gmail 400: Mail service not enabled');
    expect(plainError('IMAP login failed')).toBe('IMAP login failed');
  });
});
