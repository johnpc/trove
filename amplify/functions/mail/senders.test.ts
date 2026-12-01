import { describe, it, expect, vi } from 'vitest';
import type { ImapSession } from './imapSession';

const nodemailer = vi.hoisted(() => ({
  sendMail: vi.fn(async () => ({})),
  createTransport: vi.fn(),
}));
nodemailer.createTransport.mockImplementation(() => ({ sendMail: nodemailer.sendMail }));
vi.mock('nodemailer', () => ({ createTransport: nodemailer.createTransport }));

import { senderFor } from './senders';

const google = { clientId: 'id', clientSecret: 'secret' };
const msg = {
  from: { name: 'John', address: 'john@trove.demo' },
  to: [{ name: null, address: 'a@b.com' }],
  subject: 'Hi',
  body: 'Hello',
  inReplyTo: null,
  references: null,
  cc: [],
  bcc: [],
};
const raw = Buffer.from('Subject: Hi\r\n\r\nHello');

describe('senderFor', () => {
  it('a demo mailbox (no secret) sends nowhere', async () => {
    await expect((await senderFor(null, google)).send(msg, raw)).resolves.toBeUndefined();
  });

  it('Gmail posts the raw message into the thread; 403/401 ask for a reconnect; 400 is rejected', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response('{}', { status: 200 }));
    const refresh = vi.fn(async () => 'tok');
    const secret = { mailboxId: 'mb', owner: 'me', provider: 'GMAIL' as const, refreshToken: 'rt' };
    const s = await senderFor(secret, google, 't1', { refresh, fetchImpl });
    await s.send(msg, raw);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(String(url)).toMatch(/messages\/send$/);
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer tok');
    expect(JSON.parse(String(init?.body))).toEqual({
      raw: expect.stringMatching(/^[A-Za-z0-9_-]+$/),
      threadId: 't1',
    });
    // With a blind copy, Gmail gets a raw that CARRIES the Bcc line (it
    // delivers from it and strips it), not the header-less bytes handed in.
    await s.send({ ...msg, bcc: [{ name: null, address: 'quiet@e.com' }] }, raw);
    const sent = JSON.parse(String(fetchImpl.mock.calls[1][1]?.body)).raw as string;
    expect(Buffer.from(sent, 'base64url').toString()).toMatch(/^Bcc: quiet@e.com$/m);
    fetchImpl.mockResolvedValueOnce(new Response('', { status: 403 }));
    await expect(s.send(msg, raw)).rejects.toThrow(/Reconnect this mailbox/);
    fetchImpl.mockResolvedValueOnce(new Response('{"error":{}}', { status: 400 }));
    await expect(s.send(msg, raw)).rejects.toThrow(/rejected this message/);
    const dead = vi.fn(async () => {
      throw new Error('invalid_grant');
    });
    await expect(senderFor(secret, google, null, { refresh: dead })).rejects.toThrow(/Reconnect/);
  });

  it('IMAP accounts send over SMTP with the paired host, then file a Sent copy', async () => {
    const append = vi.fn(async () => ({}));
    const session: ImapSession = {
      connect: async () => undefined,
      logout: async () => undefined,
      mailboxOpen: async () => ({ exists: 0 }),
      list: async () => [{ path: 'INBOX' }, { path: 'Sent Messages' }],
      fetchAll: async () => [],
      search: async () => [],
      messageMove: async () => ({}),
      append,
      messageFlagsAdd: async () => true,
      messageFlagsRemove: async () => true,
    };
    const s = await senderFor(
      {
        mailboxId: 'mb',
        owner: 'me',
        provider: 'IMAP',
        imapHost: 'imap.mail.me.com',
        imapUser: 'u@icloud.com',
        imapPassword: 'pw',
      },
      google,
      null,
      { openImap: () => session },
    );
    await s.send(msg, raw);
    expect(nodemailer.createTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        host: 'smtp.mail.me.com',
        port: 587,
        auth: { user: 'u@icloud.com', pass: 'pw' },
      }),
    );
    expect(nodemailer.sendMail).toHaveBeenCalledWith({
      raw,
      envelope: { from: msg.from.address, to: msg.to.map((t) => t.address) },
    });
    // A blind copy rides the envelope, never the bytes everyone receives.
    const blind = { ...msg, bcc: [{ name: null, address: 'quiet@e.com' }] };
    await s.send(blind, raw);
    expect(nodemailer.sendMail).toHaveBeenLastCalledWith({
      raw,
      envelope: { from: msg.from.address, to: ['a@b.com', 'quiet@e.com'] },
    });
    expect(append).toHaveBeenCalledWith('Sent Messages', raw, ['\\Seen']);
  });

  it('refuses incomplete credentials', async () => {
    await expect(
      senderFor({ mailboxId: 'mb', owner: 'me', provider: 'IMAP', imapHost: 'x' }, google),
    ).rejects.toThrow(/incomplete/);
  });
});
