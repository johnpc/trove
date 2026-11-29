import { describe, it, expect } from 'vitest';
import { createStore } from './store';
import { MESSAGES } from '../../amplify/seed/fixtures/messages';

describe('fake store', () => {
  it('mirrors the seed: 2 mailboxes, 3 known senders, every message linked and default-kept for known senders', () => {
    const s = createStore('me');
    expect(s.Mailbox).toHaveLength(2);
    expect(s.KnownSender).toHaveLength(3);
    expect(s.Message).toHaveLength(MESSAGES.length);
    expect(s.Message.every((m) => s.Mailbox.some((mb) => mb.id === m.mailboxId))).toBe(true);
    expect(s.Message.filter((m) => m.kept)).toHaveLength(4);
    expect(
      s.Message.every((m) => m.owner === 'me' && m.archivedAt === null && m.seen === false),
    ).toBe(true);
  });
});
