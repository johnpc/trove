import { describe, expect, it, vi } from 'vitest';
import type { ImapFetched, ImapSearch, ImapSession } from './imapSession';
import { providerSearch } from './providerSearch';
import type { Hit } from './searchHits';

const google = { clientId: 'c', clientSecret: 's' } as never;
const raw = (s: string) =>
  Buffer.from(`From: A <a@x.io>\r\nMessage-ID: <${s}@x>\r\nSubject: ${s}\r\n\r\nbody\r\n`);

/** Each open is a NEW session; a session remembers its folder. */
function sessions() {
  const opened: string[] = [];
  let live = 0;
  let peak = 0;
  const open = () => {
    let current = '';
    const c = {
      async connect() {
        live += 1;
        peak = Math.max(peak, live);
      },
      async logout() {
        live -= 1;
      },
      async mailboxOpen(path: string) {
        current = path;
        opened.push(path);
        return { exists: 3 };
      },
      async list() {
        return ['INBOX', 'Archive', 'Sent Messages'].map((path) => ({ path }));
      },
      async search(_q: ImapSearch) {
        return current === 'Sent Messages' ? [] : [1, 2];
      },
      async fetchAll(range: string | number[]): Promise<ImapFetched[]> {
        await new Promise((r) => setTimeout(r, 5));
        return (range as number[]).map((uid) => ({
          uid,
          flags: new Set<string>(),
          source: raw(`${current}-${uid}`),
          envelope: { messageId: `<${current}-${uid}@x>`, date: new Date(2024, 0, uid) },
        }));
      },
    } as Partial<ImapSession> as ImapSession;
    return c;
  };
  return { open, opened, peakLive: () => peak };
}

describe('providerSearch (IMAP)', () => {
  it('searches every folder on its own connection at once, collecting one load at a time per folder', async () => {
    const { open, opened, peakLive } = sessions();
    const secret = {
      mailboxId: 'mb',
      owner: 'me',
      provider: 'IMAP' as const,
      imapHost: 'h',
      imapUser: 'u',
      imapPassword: 'p',
    };
    const concurrencies: number[] = [];
    const places: Record<string, object> = {};
    const collect = vi.fn(async (hits: Hit[], concurrency?: number) => {
      concurrencies.push(concurrency ?? 0);
      const out = [];
      for (const h of hits) {
        const { message, place } = await h.load();
        places[message.externalId] = place;
        out.push({ id: message.externalId, mailboxId: 'mb', receivedAt: message.receivedAt });
      }
      return out;
    });
    const rows = await providerSearch(secret, google, ['x'], ['Sent Messages'], collect, {
      openImap: open,
    });
    expect(collect).toHaveBeenCalledTimes(3);
    expect(concurrencies).toEqual([1, 1, 1]);
    expect(rows.map((r) => r.id).sort()).toEqual([
      '<Archive-1@x>',
      '<Archive-2@x>',
      '<INBOX-1@x>',
      '<INBOX-2@x>',
    ]);
    expect(places['<Archive-1@x>']).toEqual({ archived: true, folder: null });
    // Three folders, three sessions in flight together (plus the one that listed them).
    expect(peakLive()).toBe(3);
    expect(opened.filter((p) => p === 'Sent Messages')).toHaveLength(1);
  });
});
