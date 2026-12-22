import { describe, expect, it } from 'vitest';
import { imapHits, imapSearchFolders } from './imapSearch';
import type { ImapFetched, ImapSearch, ImapSession } from './imapSession';

const raw = (subject: string) =>
  Buffer.from(
    `From: Mom <mom@family.demo>\r\nMessage-ID: <${subject}@x>\r\nSubject: ${subject}\r\nDate: Mon, 1 Jan 2024 10:00:00 +0000\r\n\r\nTwo sticks of butter.\r\n`,
  );

/** A server with INBOX, Archive, Sent and a Receipts folder, whose TEXT search
 * finds by subject. */
function session(hits: Record<string, number[]>) {
  const log: string[] = [];
  let current = '';
  const c = {
    async connect() {},
    async logout() {},
    async mailboxOpen(path: string) {
      current = path;
      log.push(`open ${path}`);
      return { exists: path === 'Travel' ? 0 : 5 };
    },
    async list() {
      return ['INBOX', 'Archive', 'Sent Messages', 'Receipts', 'Travel'].map((path) => ({ path }));
    },
    async search(q: ImapSearch) {
      log.push(`search ${current} ${JSON.stringify(q)}`);
      return hits[current] ?? [];
    },
    async fetchAll(range: string | number[]): Promise<ImapFetched[]> {
      const uids = Array.isArray(range) ? range : [];
      log.push(`fetch ${current} ${uids.join(',')}`);
      return uids.map((uid) => ({
        uid,
        flags: new Set(uid % 2 ? ['\\Seen'] : []),
        source: raw(`m${uid}`),
        envelope: { messageId: `<m${uid}@x>`, date: new Date(2024, 0, uid) },
      }));
    },
  } as Partial<ImapSession> as ImapSession;
  return { c, log };
}

describe('imapSearchFolders', () => {
  it('INBOX first, then the archive, then the folders Trove knows, once each', async () => {
    const { c } = session({});
    expect(await imapSearchFolders(c, ['Sent Messages', 'Receipts', 'INBOX'])).toEqual([
      'INBOX',
      'Archive',
      'Sent Messages',
      'Receipts',
    ]);
  });
});

describe('imapHits', () => {
  it('searches each folder with TEXT per word, newest first across folders, and loads whole', async () => {
    const { c, log } = session({ INBOX: [3, 9], Archive: [12], Travel: [1] });
    const hits = await imapHits(
      c,
      ['grandma', 'pie'],
      ['INBOX', 'Archive', 'Receipts', 'Travel'],
      25,
    );
    expect(hits.map((h) => h.externalId)).toEqual(['<m12@x>', '<m9@x>', '<m3@x>']);
    expect(log).toContain('search INBOX {"text":"grandma","or":[{"text":"pie"}]}');
    // An empty folder is opened, never searched.
    expect(log.filter((l) => l.startsWith('search Travel'))).toEqual([]);
    const loaded = await hits[0].load();
    expect(log.at(-2)).toBe('open Archive');
    expect(loaded.place).toEqual({ archived: true, folder: null });
    expect(loaded.message.subject).toBe('m12');
    expect(loaded.message.read).toBe(false);
    expect((await hits[1].load()).place).toEqual({ archived: false, folder: null });
  });

  it('takes only the newest `max` UIDs of a folder', async () => {
    const { c, log } = session({ INBOX: [1, 2, 3, 4, 5] });
    const hits = await imapHits(c, ['x'], ['INBOX'], 2);
    expect(hits.map((h) => h.externalId)).toEqual(['<m5@x>', '<m4@x>']);
    expect(log).toContain('fetch INBOX 5,4');
  });

  it('a filed hit is placed in its folder', async () => {
    const { c } = session({ Receipts: [2] });
    const [hit] = await imapHits(c, ['x'], ['Receipts'], 5);
    expect((await hit.load()).place).toEqual({ archived: false, folder: 'Receipts' });
  });
});
