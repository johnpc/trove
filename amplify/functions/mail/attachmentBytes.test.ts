import { describe, expect, it, vi } from 'vitest';
import { attachmentBytes } from './attachmentBytes';
import type { ImapSession } from './imapSession';

const google = { clientId: 'id', clientSecret: 'secret' };
const PLACE: { externalId: string; remoteArchived: boolean; remoteFolder: string | null } = {
  externalId: '<msg@x>',
  remoteArchived: false,
  remoteFolder: null,
};

describe('attachmentBytes', () => {
  it('Gmail: refreshes a token and decodes the base64url payload', async () => {
    const fetchImpl = vi.fn(
      async (_url: string | URL | Request, _init?: RequestInit) =>
        new Response(JSON.stringify({ data: Buffer.from('hi').toString('base64url') })),
    );
    const bytes = await attachmentBytes(
      { mailboxId: 'mb', owner: 'me', provider: 'GMAIL', refreshToken: 'rt' },
      google,
      { ...PLACE, externalId: 'g1' },
      'A1',
      { refresh: async () => 'tok', fetchImpl: fetchImpl as typeof fetch },
    );
    expect(bytes.toString()).toBe('hi');
    expect(fetchImpl.mock.calls[0][0]).toContain('/messages/g1/attachments/A1');
  });

  const raw = Buffer.from(
    [
      'From: a@b.co',
      'Subject: x',
      'Content-Type: multipart/mixed; boundary="B"',
      '',
      '--B',
      'Content-Type: text/plain',
      '',
      'hello',
      '--B',
      'Content-Type: text/plain; name="note.txt"',
      'Content-Disposition: attachment; filename="note.txt"',
      '',
      'the file',
      '--B--',
      '',
    ].join('\r\n'),
  );

  function session(found: number[] | false = [7]) {
    const opened: string[] = [];
    const s = {
      connect: vi.fn(async () => undefined),
      logout: vi.fn(async () => undefined),
      list: async () => [{ path: 'INBOX' }, { path: 'Archive' }],
      mailboxOpen: async (p: string) => {
        opened.push(p);
        return { exists: 1 };
      },
      search: async () => found,
      fetchAll: async (range: number[]) =>
        range[0] === 7 || range[0] === 9 ? [{ uid: range[0], source: raw }] : [],
    } as Partial<ImapSession> as ImapSession;
    return { s, opened };
  }
  const imap = (s: ImapSession, place = PLACE, part = '0') =>
    attachmentBytes(
      {
        mailboxId: 'mb',
        owner: 'me',
        provider: 'IMAP',
        imapHost: 'imap.x',
        imapUser: 'u',
        imapPassword: 'p',
      },
      google,
      place,
      part,
      { openImap: () => s },
    );

  it('IMAP: opens the folder the provider has it in, finds it by Message-ID, parses the part', async () => {
    const { s, opened } = session();
    expect((await imap(s)).toString()).toBe('the file');
    expect(opened).toEqual(['INBOX']);
    const archived = session();
    await imap(archived.s, { ...PLACE, remoteArchived: true });
    expect(archived.opened).toEqual(['Archive']);
    const filed = session();
    await imap(filed.s, { ...PLACE, remoteFolder: 'Receipts' });
    expect(filed.opened).toEqual(['Receipts']);
    expect(s.logout).toHaveBeenCalled();
  });

  it('IMAP: a uid: id is fetched directly; gone messages and parts are said so', async () => {
    const { s } = session(false);
    expect((await imap(s, { ...PLACE, externalId: 'uid:9' })).toString()).toBe('the file');
    await expect(imap(s)).rejects.toThrow('no longer at the provider');
    await expect(imap(session([3]).s)).rejects.toThrow('no longer at the provider');
    await expect(imap(session().s, PLACE, '5')).rejects.toThrow('no longer there');
  });

  it('refuses incomplete credentials', async () => {
    await expect(
      attachmentBytes({ mailboxId: 'mb', owner: 'me', provider: 'IMAP' }, google, PLACE, '0'),
    ).rejects.toThrow('incomplete credentials');
  });
});
