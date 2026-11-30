import { describe, it, expect, vi } from 'vitest';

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
};

describe('senderFor', () => {
  it('a demo mailbox (no secret) sends nowhere', async () => {
    await expect((await senderFor(null, google)).send(msg)).resolves.toBeUndefined();
  });

  it('Gmail posts the raw message with a refreshed token; 403 means the scope is missing', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response('{}', { status: 200 }));
    const refresh = vi.fn(async () => 'tok');
    const s = await senderFor(
      { mailboxId: 'mb', owner: 'me', provider: 'GMAIL', refreshToken: 'rt' },
      google,
      { refresh, fetchImpl },
    );
    await s.send(msg);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(String(url)).toMatch(/messages\/send$/);
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer tok');
    expect(JSON.parse(String(init?.body)).raw).toMatch(/^[A-Za-z0-9_-]+$/);
    fetchImpl.mockResolvedValueOnce(new Response('', { status: 403 }));
    await expect(s.send(msg)).rejects.toThrow(/permission to send/);
  });

  it('IMAP accounts send over SMTP with the paired host and the app password', async () => {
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
    );
    await s.send({ ...msg, inReplyTo: '<x@y>' });
    expect(nodemailer.createTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        host: 'smtp.mail.me.com',
        port: 587,
        auth: { user: 'u@icloud.com', pass: 'pw' },
      }),
    );
    expect(nodemailer.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        subject: 'Hi',
        inReplyTo: '<x@y>',
        to: [{ name: '', address: 'a@b.com' }],
      }),
    );
  });

  it('refuses incomplete credentials', async () => {
    await expect(
      senderFor({ mailboxId: 'mb', owner: 'me', provider: 'IMAP', imapHost: 'x' }, google),
    ).rejects.toThrow(/incomplete/);
  });
});
