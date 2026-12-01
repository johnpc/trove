import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  mailboxCreate: vi.fn(),
  folderCreate: vi.fn(),
  senderCreate: vi.fn(),
  messageCreate: vi.fn(),
  purge: vi.fn(),
  mailboxList: vi.fn(async () => ({ data: [] as object[] })),
}));
vi.mock('./seedClient', () => ({
  USER: { authMode: 'userPool' },
  client: {
    mutations: { deleteAccount: mocks.purge },
    models: {
      Mailbox: { create: mocks.mailboxCreate, list: mocks.mailboxList, tag: 'mailbox' },
      Folder: { create: mocks.folderCreate, tag: 'folder' },
      KnownSender: { create: mocks.senderCreate, tag: 'sender' },
      Message: { create: mocks.messageCreate, tag: 'message' },
    },
  },
}));

import { clearAll, defaultKept, seedInbox, seedMailboxes, seedMessages } from './seedInbox';
import { MESSAGES } from './fixtures/messages';
import { MAILBOXES } from './fixtures/mailboxes';
import { KNOWN_SENDERS } from './fixtures/knownSenders';

describe('seedInbox', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.mailboxCreate.mockImplementation(async (input: { displayName: string }) => ({
      data: { id: `mb-${input.displayName.toLowerCase()}` },
    }));
    mocks.senderCreate.mockResolvedValue({ data: { id: 's' } });
    mocks.folderCreate.mockResolvedValue({ data: { id: 'f' } });
    mocks.messageCreate.mockResolvedValue({ data: { id: 'm' } });
    mocks.purge.mockResolvedValue({ data: true });
  });

  it('clears through the deleteAccount purge (a client may not delete rows), as the user', async () => {
    await clearAll();
    expect(mocks.purge).toHaveBeenCalledWith({ authMode: 'userPool' });
    mocks.purge.mockResolvedValue({ data: null, errors: [{ message: 'nope' }] });
    await expect(clearAll()).rejects.toThrow(/nope/);
  });

  it('defaultKept is true only for known senders (case-insensitive)', () => {
    const known = new Set(['priya@acme-widgets.demo']);
    const [priya, mom] = [MESSAGES[0], MESSAGES[1]];
    expect(defaultKept(priya, known)).toBe(true);
    expect(defaultKept(mom, known)).toBe(false);
    expect(defaultKept({ ...priya, fromAddress: 'PRIYA@acme-widgets.demo' }, known)).toBe(true);
  });

  it('seedMailboxes maps fixture keys to created ids', async () => {
    const ids = await seedMailboxes();
    expect(ids.get('personal')).toBe('mb-personal');
    expect(ids.get('work')).toBe('mb-work');
    expect(mocks.mailboxCreate).toHaveBeenCalledTimes(MAILBOXES.length);
    // Each demo mailbox gets its folders, owned by the user like the mailbox.
    // Every mailbox gets its Sent folder, then its own folders.
    expect(mocks.folderCreate).toHaveBeenCalledTimes(
      MAILBOXES.flatMap((m) => m.folders).length + MAILBOXES.length,
    );
    expect(mocks.folderCreate).toHaveBeenCalledWith(
      { mailboxId: 'mb-personal', externalId: 'Receipts', name: 'Receipts' },
      { authMode: 'userPool' },
    );
  });

  it('seedMailboxes reuses a demo mailbox that already exists instead of making a twin', async () => {
    mocks.mailboxList.mockResolvedValueOnce({
      data: [{ id: 'had', provider: 'DEMO', address: MAILBOXES[0].address }],
    });
    const ids = await seedMailboxes();
    expect(ids.get(MAILBOXES[0].key)).toBe('had');
    expect(mocks.mailboxCreate).toHaveBeenCalledTimes(MAILBOXES.length - 1);
  });

  it('seedMailboxes throws when a create fails', async () => {
    mocks.mailboxCreate.mockResolvedValue({ data: null, errors: [{ message: 'denied' }] });
    await expect(seedMailboxes()).rejects.toThrow(/denied/);
  });

  it('seedMessages writes every fixture with kept defaulted from known senders', async () => {
    const ids = new Map([
      ['personal', 'p'],
      ['work', 'w'],
    ]);
    const known = new Set(KNOWN_SENDERS.map((s) => s.address));
    const n = await seedMessages(ids, known);
    expect(n).toBe(MESSAGES.length);
    const kept = mocks.messageCreate.mock.calls.filter((c) => c[0].kept).length;
    expect(kept).toBe(MESSAGES.filter((m) => known.has(m.fromAddress)).length);
    expect(mocks.messageCreate.mock.calls[0][0]).not.toHaveProperty('mailbox');
    expect(mocks.messageCreate.mock.calls[0][0].mailboxId).toBe('w');
    // The body rides on the row: a client cannot create a MessageBody by the message's id.
    expect(mocks.messageCreate.mock.calls[0][0].body).toBe(MESSAGES[0].body);
  });

  it('seedMessages throws when a create fails instead of seeding half an inbox', async () => {
    mocks.messageCreate.mockResolvedValue({ data: null, errors: [{ message: 'denied' }] });
    await expect(seedMessages(new Map([['work', 'w']]), new Set())).rejects.toThrow(/denied/);
  });

  it('seedMessages rejects an unknown mailbox key', async () => {
    await expect(seedMessages(new Map(), new Set())).rejects.toThrow(/Unknown mailbox/);
  });

  it('seedInbox runs the three phases', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    await seedInbox();
    expect(mocks.senderCreate).toHaveBeenCalledTimes(KNOWN_SENDERS.length);
    expect(mocks.messageCreate).toHaveBeenCalledTimes(MESSAGES.length);
    expect(log).toHaveBeenCalledWith(expect.stringMatching(/Seeded 2 mailboxes/));
    log.mockRestore();
  });
});
