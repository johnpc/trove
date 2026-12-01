import { describe, it, expect } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { namesOn } from './addressLine';
import { composeHref, draftFor, othersOn, prefixed, quoteOf } from './composeDraft';
import { draftProblem } from './draftProblem';

describe('composeDraft', () => {
  const m = makeMessage({
    id: 'm1',
    mailboxId: 'mb-a',
    fromName: 'Mom',
    fromAddress: 'mom@family.demo',
    subject: 'Thanksgiving photos',
    body: 'line 1\nline 2',
    externalId: 'gmail-id-1',
    messageId: '<abc@mail>',
    references: '<old@mail>',
    threadId: 't-9',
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
      threadId: 't-9',
    });
    // The chain the original carried, then its own id, so a reply to a reply threads.
    expect(d.references).toBe('<old@mail> <abc@mail>');
    expect(d.body).toContain('Mom <mom@family.demo> wrote:\n> line 1\n> line 2');
    expect(quoteOf(m)).toMatch(/^\n\nOn .*2026.*wrote:/);
  });

  it('reply-all keeps everyone else on the thread in Cc, never the sender twice nor ourselves', () => {
    const thread = makeMessage({
      ...m,
      to: 'Me <me@trove.demo>, Ann <ann@c.org>',
      cc: 'bob@d.com, Mom <mom@family.demo>',
    });
    const d = draftFor('?mode=replyAll&quote=m1', thread, 'x', ['me@trove.demo']);
    expect(d.kind).toBe('replyAll');
    expect(d.to).toBe('mom@family.demo');
    expect(d.cc).toBe('Ann <ann@c.org>, bob@d.com');
    expect(d.subject).toBe('Re: Thanksgiving photos');
    expect(d.inReplyTo).toBe('<abc@mail>');
    expect(othersOn(thread, [])).toHaveLength(3);
    // Every address we own is ours, and a person listed twice is one recipient.
    const twice = makeMessage({
      ...m,
      to: 'Ann <ann@c.org>, Me <me@trove.demo>',
      cc: 'ann@c.org, Bob <bob@d.io>, Doe, John <jd@x.io>, other@trove.demo',
    });
    expect(othersOn(twice, ['me@trove.demo', 'other@trove.demo'])).toEqual([
      'Ann <ann@c.org>',
      'Bob <bob@d.io>',
      'Doe, John <jd@x.io>',
    ]);
    expect(namesOn(twice.cc ?? '', ['other@trove.demo'])).toBe('ann@c.org, Bob, Doe John, me');
    expect(namesOn('"Doe, John" <jd@x.io>, Me <me@trove.demo>')).toBe('Doe John, Me');
    // A plain reply leaves Cc empty even when the thread had others.
    expect(draftFor('?mode=reply&quote=m1', thread, 'x', ['me@trove.demo']).cc).toBe('');
  });

  it('forwards with an empty To; a missing quote or no mode means a new message', () => {
    expect(draftFor('?mode=forward&quote=m1', m, 'x')).toMatchObject({
      kind: 'forward',
      to: '',
      subject: 'Fwd: Thanksgiving photos',
      inReplyTo: null,
      threadId: null,
    });
    expect(draftFor('?mode=reply&quote=gone', undefined, 'x')).toEqual({
      kind: 'new',
      mailboxId: 'x',
      to: '',
      subject: '',
      body: '',
      cc: '',
      bcc: '',
      attachments: '',
      inReplyTo: null,
      threadId: null,
      references: null,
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
    expect(draftProblem({ ...ok, to: '' })).toMatch(/recipient/);
    expect(draftProblem({ ...ok, to: 'nobody' })).toMatch(/does not look right: nobody/);
    expect(draftProblem({ ...ok, to: 'Ann <ann@c.org>, foo@' })).toMatch(/foo@/);
    expect(draftProblem({ ...ok, cc: 'nope' })).toMatch(/does not look right: nope/);
    expect(draftProblem({ ...ok, cc: 'Cy <cy@d.com>' })).toBeNull();
    expect(draftProblem({ ...ok, subject: ' ', body: '' })).toMatch(/subject or a message/);
    expect(draftProblem({ ...ok, subject: '', body: 'hi' })).toBeNull();
  });
});
