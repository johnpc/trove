import { describe, it, expect, vi } from 'vitest';
import { runSend, type SendClient } from './runSend';
import { base64url, recipientsOf, smtpHostFor, toRfc822 } from './send';

describe('send helpers', () => {
  it('parses recipients and refuses none', () => {
    expect(recipientsOf('a@b.com, Ann <ann@c.org>')).toEqual([
      { name: null, address: 'a@b.com' },
      { name: 'Ann', address: 'ann@c.org' },
    ]);
    expect(() => recipientsOf('')).toThrow(/recipient/);
  });

  it('writes RFC 5322 text with reply headers and CRLF', () => {
    const text = toRfc822(
      {
        from: { name: 'John', address: 'john@trove.demo' },
        to: [{ name: null, address: 'a@b.com' }],
        subject: 'Hi\nthere',
        body: 'line 1\nline 2',
        inReplyTo: '<x@y>',
      },
      new Date('2026-11-30T12:00:00Z'),
    );
    expect(text).toContain('From: John <john@trove.demo>\r\nTo: a@b.com\r\nSubject: Hi there\r\n');
    expect(text).toContain('In-Reply-To: <x@y>\r\nReferences: <x@y>');
    expect(text.endsWith('\r\n\r\nline 1\r\nline 2')).toBe(true);
    expect(base64url('hi?>')).toBe('aGk_Pg');
  });

  it('pairs SMTP hosts with IMAP hosts', () => {
    expect(smtpHostFor('imap.mail.me.com')).toBe('smtp.mail.me.com');
    expect(smtpHostFor('mail.example.org')).toBe('mail.example.org');
  });
});

describe('runSend', () => {
  const client = (owner: string | null): SendClient => ({
    models: {
      Mailbox: {
        get: async () => ({
          data: owner === null ? null : { owner, displayName: 'Personal', address: 'me@x.io' },
        }),
      },
    },
  });
  const args = { mailboxId: 'mb', to: 'Ann <ann@c.org>', subject: 'Hi', body: 'Hello' };

  it('sends from the mailbox and notes every recipient', async () => {
    const sender = { send: vi.fn(async () => undefined) };
    const noteRecipient = vi.fn(async () => undefined);
    expect(await runSend(client('me'), 'me', args, { sender, noteRecipient })).toBe(true);
    expect(sender.send).toHaveBeenCalledWith({
      from: { name: 'Personal', address: 'me@x.io' },
      to: [{ name: 'Ann', address: 'ann@c.org' }],
      subject: 'Hi',
      body: 'Hello',
      inReplyTo: null,
    });
    expect(noteRecipient).toHaveBeenCalledWith('me', 'ann@c.org', 'Ann');
  });

  it('refuses a mailbox the caller does not own and never sends', async () => {
    const sender = { send: vi.fn(async () => undefined) };
    const deps = { sender, noteRecipient: vi.fn(async () => undefined) };
    await expect(runSend(client('you'), 'me', args, deps)).rejects.toThrow(/not found/);
    await expect(runSend(client(null), 'me', args, deps)).rejects.toThrow(/not found/);
    expect(sender.send).not.toHaveBeenCalled();
  });
});
