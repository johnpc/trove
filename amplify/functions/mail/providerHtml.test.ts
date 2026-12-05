import { describe, expect, it, vi } from 'vitest';
import type { ImapSession } from './imapSession';
import { providerHtml } from './providerHtml';

const google = { clientId: 'id', clientSecret: 'secret' };
const PLACE = { externalId: '<digest@usps>', remoteArchived: false, remoteFolder: null };
const b64url = (s: string) => Buffer.from(s).toString('base64url');

describe('providerHtml', () => {
  it('Gmail: reads the full message and returns its HTML part', async () => {
    const fetchImpl = vi.fn(
      async (_url: string | URL | Request, _init?: RequestInit) =>
        new Response(
          JSON.stringify({
            payload: { mimeType: 'text/html', body: { data: b64url('<p>Your mail today</p>') } },
          }),
        ),
    );
    const html = await providerHtml(
      { mailboxId: 'mb', owner: 'me', provider: 'GMAIL', refreshToken: 'rt' },
      google,
      { ...PLACE, externalId: 'g1' },
      { refresh: async () => 'tok', fetchImpl: fetchImpl as typeof fetch },
    );
    expect(html).toBe('<p>Your mail today</p>');
    expect(fetchImpl.mock.calls[0][0]).toContain('/messages/g1?format=full');
  });

  it('IMAP: reads the message where the provider has it and returns its HTML, or none', async () => {
    const mime = (html: string | null) =>
      Buffer.from(
        [
          'From: a@b.co',
          'Subject: Daily Digest',
          `Content-Type: ${html ? 'text/html' : 'text/plain'}`,
          '',
          html ?? 'only text',
          '',
        ].join('\r\n'),
      );
    const session = (source: Buffer) =>
      ({
        connect: vi.fn(async () => undefined),
        logout: vi.fn(async () => undefined),
        list: async () => [{ path: 'INBOX' }],
        mailboxOpen: async () => ({ exists: 1 }),
        search: async () => [7],
        fetchAll: async () => [{ uid: 7, source }],
      }) as Partial<ImapSession> as ImapSession;
    const secret = {
      mailboxId: 'mb',
      owner: 'me',
      provider: 'IMAP' as const,
      imapHost: 'imap.x',
      imapUser: 'u',
      imapPassword: 'p',
    };
    const withHtml = session(mime('<p>Scans</p>'));
    expect(await providerHtml(secret, google, PLACE, { openImap: () => withHtml })).toContain(
      '<p>Scans</p>',
    );
    const textOnly = session(mime(null));
    expect(await providerHtml(secret, google, PLACE, { openImap: () => textOnly })).toBe('');
  });
});
