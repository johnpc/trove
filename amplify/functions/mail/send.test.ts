import { describe, it, expect, vi } from 'vitest';
import { audienceOf } from './audience';
import { rememberRecipients, runSend, type SendClient } from './runSend';
import type { MailSender } from './send';
import { base64url, recipientsOf, smtpHostFor, toMime } from './send';

describe('send helpers', () => {
  it('parses recipients, refuses none, and refuses a malformed address', () => {
    expect(recipientsOf('a@b.com, Ann <ann@c.org>')).toEqual([
      { name: null, address: 'a@b.com' },
      { name: 'Ann', address: 'ann@c.org' },
    ]);
    expect(() => recipientsOf('')).toThrow(/recipient/);
    expect(() => recipientsOf('foo@')).toThrow(/does not look right: foo@/);
    expect(() => recipientsOf('a@b.com\r\nBcc: x@y.io')).toThrow(/does not look right/);
  });

  it('builds a MIME message with encoded headers and reply threading', async () => {
    const raw = (
      await toMime(
        {
          from: { name: 'Jöhn', address: 'john@trove.demo' },
          to: [{ name: null, address: 'a@b.com' }],
          cc: [{ name: 'Cy', address: 'cy@d.com' }],
          bcc: [{ name: null, address: 'quiet@e.com' }],
          subject: 'Re: Thanksgiving 🎉',
          body: 'line 1\nline 2',
          inReplyTo: '<x@y>',
          references: '<w@y> <x@y>',
        },
        new Date('2026-11-30T12:00:00Z'),
      )
    ).toString('utf8');
    expect(raw).toMatch(/^From: =\?UTF-8\?/m);
    expect(raw).toMatch(/^Subject: =\?UTF-8\?/m);
    expect(raw).toMatch(/^To: a@b.com$/m);
    expect(raw).toMatch(/^In-Reply-To: <x@y>$/m);
    expect(raw).toMatch(/^References: <w@y> <x@y>$/m);
    expect(raw).toContain('line 1\nline 2');
    // Blind copies never reach the headers others read — unless the provider
    // (Gmail's API) delivers from the header and strips it itself.
    expect(raw).not.toMatch(/^Bcc:/m);
    const msg = {
      from: { name: 'J', address: 'john@trove.demo' },
      to: [{ name: null, address: 'a@b.com' }],
      cc: [],
      bcc: [{ name: null, address: 'quiet@e.com' }],
      subject: 'x',
      body: 'y',
      inReplyTo: null,
      references: null,
    };
    expect((await toMime(msg, new Date(), true)).toString()).toMatch(/^Bcc: quiet@e.com$/m);
    expect(base64url(Buffer.from('hi?>'))).toBe('aGk_Pg');
  });

  it('pairs SMTP hosts with IMAP hosts', () => {
    expect(smtpHostFor('imap.mail.me.com')).toBe('smtp.mail.me.com');
    expect(smtpHostFor('outlook.office365.com')).toBe('smtp.office365.com');
    expect(smtpHostFor('mail.example.org')).toBe('mail.example.org');
  });
});

describe('runSend', () => {
  const client = (owner: string | null): SendClient => ({
    models: {
      Mailbox: {
        listMailboxByOwner: async ({ owner: who }: { owner: string }) => ({
          data:
            owner !== null && who === owner
              ? [{ id: 'mb', displayName: 'Personal', address: 'me@x.io' }]
              : [],
        }),
      },
    },
  });
  const args = { mailboxId: 'mb', to: 'Ann <ann@c.org>', subject: 'Hi', body: 'Hello' };

  it('sends from the mailbox with the built MIME and notes every recipient', async () => {
    const sendFn = vi.fn<MailSender['send']>(async () => undefined);
    const sender = async () => ({ send: sendFn });
    const noteRecipient = vi.fn(async () => undefined);
    expect(await runSend(client('me'), 'me', args, { sender, noteRecipient })).toBe(true);
    const [msg, raw] = sendFn.mock.calls[0];
    expect(msg).toEqual({
      from: { name: 'Personal', address: 'me@x.io' },
      to: [{ name: 'Ann', address: 'ann@c.org' }],
      cc: [],
      bcc: [],
      subject: 'Hi',
      body: 'Hello',
      inReplyTo: null,
      references: null,
      attachments: [],
    });
    expect(raw.toString()).toMatch(/^Subject: Hi$/m);
    expect(msg.cc).toEqual([]);
    expect(noteRecipient).toHaveBeenCalledWith('me', 'ann@c.org', 'Ann');
  });

  it('delivers each address once: a Cc repeated or already in To is dropped', async () => {
    const sendFn = vi.fn<MailSender['send']>(async () => undefined);
    const noteRecipient = vi.fn(async () => undefined);
    const dup = {
      ...args,
      to: 'ann@c.org, Ann <ann@c.org>',
      cc: 'ann@c.org, Bob <bob@d.io>, bob@d.io',
    };
    await runSend(client('me'), 'me', dup, {
      sender: async () => ({ send: sendFn }),
      noteRecipient,
    });
    const [msg] = sendFn.mock.calls[0];
    expect(msg.to.map((p) => p.address)).toEqual(['ann@c.org']);
    expect(msg.cc.map((p) => p.address)).toEqual(['bob@d.io']);
  });

  it('blind copies are delivered, kept out of the headers, and remembered', async () => {
    const sendFn = vi.fn<MailSender['send']>(async () => undefined);
    const noteRecipient = vi.fn(async () => undefined);
    const withBcc = { ...args, cc: 'bob@d.io', bcc: 'Quiet <quiet@e.com>, bob@d.io, ann@c.org' };
    await runSend(client('me'), 'me', withBcc, {
      sender: async () => ({ send: sendFn }),
      noteRecipient,
    });
    const [msg, raw] = sendFn.mock.calls[0];
    expect(msg.bcc).toEqual([{ name: 'Quiet', address: 'quiet@e.com' }]);
    expect(raw.toString()).not.toMatch(/^Bcc:/m);
    expect(noteRecipient).toHaveBeenCalledWith('me', 'quiet@e.com', 'Quiet');
  });

  it('refuses a mailbox the caller does not own and never sends', async () => {
    const send = vi.fn(async () => undefined);
    const sender = vi.fn(async () => ({ send }));
    const deps = { sender, noteRecipient: vi.fn(async () => undefined) };
    await expect(runSend(client('you'), 'me', args, deps)).rejects.toThrow(/not found/);
    await expect(runSend(client(null), 'me', args, deps)).rejects.toThrow(/not found/);
    expect(sender).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it('rememberRecipients writes each new address once and skips known ones', async () => {
    const upsert = vi.fn(async () => undefined);
    const note = rememberRecipients(new Set(['old@x.io']), upsert);
    await note('me', 'Old@x.io', null);
    await note('me', 'new@x.io', 'New');
    await note('me', 'NEW@x.io', 'New');
    expect(upsert).toHaveBeenCalledTimes(1);
    expect(upsert).toHaveBeenCalledWith('me', 'new@x.io', 'New');
  });
});

describe('audienceOf', () => {
  it('nobody is on two lines, and each line holds an address once', () => {
    expect(
      audienceOf({
        to: 'ann@c.org, Ann <ann@c.org>',
        cc: 'ann@c.org, bob@d.io, bob@d.io',
        bcc: 'bob@d.io, ann@c.org, Quiet <quiet@e.com>, quiet@e.com',
      }),
    ).toEqual({
      // The FIRST spelling of an address wins, bare or named.
      to: [{ name: null, address: 'ann@c.org' }],
      cc: [{ name: null, address: 'bob@d.io' }],
      bcc: [{ name: 'Quiet', address: 'quiet@e.com' }],
    });
    expect(audienceOf({ to: 'a@b.co' })).toEqual({
      to: [{ name: null, address: 'a@b.co' }],
      cc: [],
      bcc: [],
    });
  });
});

describe('runSend with files', () => {
  const client = (): SendClient => ({
    models: {
      Mailbox: {
        listMailboxByOwner: async () => ({
          data: [{ id: 'mb', displayName: 'Personal', address: 'me@x.io' }],
        }),
      },
    },
  });

  it('attaches the files the draft named, writes them into the MIME, and drops them once sent', async () => {
    const sendFn = vi.fn<MailSender['send']>(async () => undefined);
    const files = {
      fetch: vi.fn(async () => [
        { filename: 'note.txt', content: Buffer.from('hello'), contentType: 'text/plain' },
      ]),
      drop: vi.fn(async () => undefined),
    };
    const text = JSON.stringify([
      { key: 'outgoing/i/1-note.txt', name: 'note.txt', mime: 'text/plain', size: 5 },
    ]);
    await runSend(
      client(),
      'me',
      { mailboxId: 'mb', to: 'a@b.co', subject: 'Hi', body: 'see attached', attachments: text },
      { sender: async () => ({ send: sendFn }), noteRecipient: async () => undefined, files },
    );
    expect(files.fetch).toHaveBeenCalledWith(text);
    const [, raw] = sendFn.mock.calls[0];
    expect(raw.toString()).toMatch(/Content-Type: multipart\/mixed/);
    expect(raw.toString()).toMatch(/Content-Disposition: attachment; filename=note.txt/);
    expect(raw.toString()).toContain(Buffer.from('hello').toString('base64'));
    expect(files.drop).toHaveBeenCalledWith(text);
  });
});
