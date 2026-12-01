import { describe, expect, it } from 'vitest';
import type { InboxMessage } from '../inbox/triage';
import { conversationKey, conversationOf, peopleOn, related, sameSubject } from './conversation';

const msg = (id: string, over: Partial<InboxMessage> = {}): InboxMessage =>
  ({
    id,
    mailboxId: 'mb',
    fromName: 'A',
    fromAddress: 'a@x.io',
    subject: 'Hello',
    receivedAt: `2026-11-0${id.length}T00:00:00Z`,
    ...over,
  }) as InboxMessage;

describe('conversation', () => {
  it('keys by thread, else the root reference, else the message id', () => {
    expect(conversationKey(msg('a', { threadId: 'T' }))).toBe('t:T');
    expect(conversationKey(msg('a', { references: '<r@x> <s@x>', messageId: '<s@x>' }))).toBe(
      'r:<r@x>',
    );
    expect(conversationKey(msg('a', { messageId: '<s@x>' }))).toBe('r:<s@x>');
    expect(conversationKey(msg('a'))).toBeNull();
  });

  it('reads subjects past their prefixes and the people on a message', () => {
    expect(sameSubject('Re: Re: Climbing', 'climbing')).toBe(true);
    expect(sameSubject('Fwd: Climbing', 'Climbing plans')).toBe(false);
    expect([...peopleOn(msg('a', { to: 'B <b@y.io>, c@z.io', cc: 'A <a@x.io>' }))].sort()).toEqual([
      'a@x.io',
      'b@y.io',
      'c@z.io',
    ]);
  });

  it('relates by key, by a reference to the other, or by subject with someone in common', () => {
    const root = msg('a', { messageId: '<a@x>' });
    const reply = msg('bb', { references: '<a@x>', messageId: '<b@y>', subject: 'Re: Hello' });
    expect(related(root, reply)).toBe(true);
    expect(related(reply, root)).toBe(true);
    const sameThread = msg('cc', { threadId: 'T', subject: 'other' });
    expect(related(msg('d', { threadId: 'T' }), sameThread)).toBe(true);
    const bySubject = msg('ee', { subject: 'Re: hello', fromAddress: 'q@q.io', to: 'a@x.io' });
    expect(related(root, bySubject)).toBe(true);
    const stranger = msg('ff', { subject: 'Re: hello', fromAddress: 'q@q.io', to: 'z@z.io' });
    expect(related(root, stranger)).toBe(false);
    expect(related(root, root)).toBe(false);
  });

  it('lists the rest of a conversation oldest first, each once', () => {
    const root = msg('a', { messageId: '<a@x>' });
    const r1 = msg('bb', { references: '<a@x>', receivedAt: '2026-11-02T00:00:00Z' });
    const r2 = msg('ccc', { references: '<a@x>', receivedAt: '2026-11-01T00:00:00Z' });
    const other = msg('dddd', { subject: 'Lunch' });
    expect(conversationOf(root, [r1, other, r2, r1, root]).map((m) => m.id)).toEqual(['ccc', 'bb']);
  });
});
