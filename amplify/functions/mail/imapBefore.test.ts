import { describe, it, expect, vi } from 'vitest';
import { exceptMessageIds, inboxUidsBefore, moveUids } from './imapBefore';
import type { ImapSession } from './imapSession';

type Used = Pick<ImapSession, 'mailboxOpen' | 'search' | 'fetchAll' | 'messageMove'>;
/** Only the four calls these helpers make; the rest of the session is never touched. */
const session = (over: Partial<Used> = {}): ImapSession => {
  const used: Used = {
    mailboxOpen: vi.fn(async () => ({ exists: 3 })),
    search: vi.fn(async () => [1, 2, 3]),
    fetchAll: vi.fn(async () => [
      { uid: 1, envelope: { messageId: '<keep@x>' } },
      { uid: 2, envelope: { messageId: '<go@x>' } },
      { uid: 3 },
    ]),
    messageMove: vi.fn(async () => ({})),
    ...over,
  };
  return used as ImapSession;
};

describe('imapBefore', () => {
  it('searches the inbox for mail before the cutoff', async () => {
    const c = session();
    expect(await inboxUidsBefore(c, '2026-11-23T00:00:00Z')).toEqual([1, 2, 3]);
    expect(c.search).toHaveBeenCalledWith(
      { before: new Date('2026-11-23T00:00:00Z') },
      { uid: true },
    );
    const empty = session({ mailboxOpen: vi.fn(async () => ({ exists: 0 })) });
    expect(await inboxUidsBefore(empty, '2026-11-23T00:00:00Z')).toEqual([]);
  });

  it('leaves kept Message-IDs where they are, fetching envelopes only when it must', async () => {
    const c = session();
    expect(await exceptMessageIds(c, [1, 2, 3], new Set())).toEqual([1, 2, 3]);
    expect(c.fetchAll).not.toHaveBeenCalled();
    expect(await exceptMessageIds(c, [1, 2, 3], new Set(['<keep@x>']))).toEqual([2, 3]);
  });

  it('moves in slices of five hundred', async () => {
    const c = session();
    await moveUids(
      c,
      Array.from({ length: 1200 }, (_, i) => i + 1),
      'Archive',
    );
    expect(c.messageMove).toHaveBeenCalledTimes(3);
    const last = vi.mocked(c.messageMove).mock.calls[2][0];
    expect([last.length, last[0], last.at(-1)]).toEqual([200, 1001, 1200]);
  });
});
