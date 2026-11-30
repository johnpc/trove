import { describe, it, expect } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { composeHref, draftFor, draftProblem, prefixed, quoteOf } from './composeDraft';

describe('composeDraft', () => {
  const m = makeMessage({
    id: 'm1',
    mailboxId: 'mb-a',
    fromName: 'Mom',
    fromAddress: 'mom@family.demo',
    subject: 'Thanksgiving photos',
    body: 'line 1\nline 2',
    externalId: '<abc@mail>',
    receivedAt: '2026-11-29T09:05:00Z',
  });

  it('prefixes subjects once', () => {
    expect(prefixed('reply', 'Hi')).toBe('Re: Hi');
    expect(prefixed('reply', 're: Hi')).toBe('re: Hi');
    expect(prefixed('forward', 'Hi')).toBe('Fwd: Hi');
    expect(prefixed('new', 'Hi')).toBe('Hi');
  });

  it('quotes the original under a reply, addressed to the sender, threaded', () => {
    const d = draftFor('?mode=reply&quote=m1', m, 'mb-default');
    expect(d).toMatchObject({
      kind: 'reply',
      mailboxId: 'mb-a',
      to: 'mom@family.demo',
      subject: 'Re: Thanksgiving photos',
      inReplyTo: '<abc@mail>',
    });
    expect(d.body).toContain('Mom <mom@family.demo> wrote:\n> line 1\n> line 2');
    expect(quoteOf(m)).toMatch(/^\n\nOn .*wrote:/);
  });

  it('forwards with an empty To; a missing quote or no mode means a new message', () => {
    expect(draftFor('?mode=forward&quote=m1', m, 'x')).toMatchObject({
      kind: 'forward',
      to: '',
      subject: 'Fwd: Thanksgiving photos',
      inReplyTo: null,
    });
    expect(draftFor('?mode=reply&quote=gone', undefined, 'x')).toEqual({
      kind: 'new',
      mailboxId: 'x',
      to: '',
      subject: '',
      body: '',
      inReplyTo: null,
    });
    expect(draftFor('?mailbox=mb-b&to=a@b.com&subject=Yo', undefined, 'x')).toMatchObject({
      mailboxId: 'mb-b',
      to: 'a@b.com',
      subject: 'Yo',
    });
    expect(composeHref('reply', m)).toBe('/compose?mode=reply&quote=m1');
  });

  it('names what blocks sending', () => {
    const ok = draftFor('?to=a@b.com&subject=Hi', undefined, 'mb');
    expect(draftProblem(ok)).toBeNull();
    expect(draftProblem({ ...ok, mailboxId: '' })).toMatch(/mailbox/);
    expect(draftProblem({ ...ok, to: 'nobody' })).toMatch(/recipient/);
    expect(draftProblem({ ...ok, subject: ' ', body: '' })).toMatch(/subject or a message/);
    expect(draftProblem({ ...ok, subject: '', body: 'hi' })).toBeNull();
  });
});
