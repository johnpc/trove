import { describe, it, expect } from 'vitest';
import { mailboxTag } from './mailboxTag';

describe('mailboxTag', () => {
  it('names the provider and folds the sync state into it', () => {
    expect(mailboxTag({ provider: 'DEMO', syncStatus: null })).toBe('Demo');
    expect(mailboxTag({ provider: 'GMAIL', syncStatus: 'READY' })).toBe('Gmail');
    expect(mailboxTag({ provider: 'GMAIL', syncStatus: 'SYNCING' })).toBe('Gmail · syncing');
    expect(mailboxTag({ provider: 'IMAP', syncStatus: 'CONNECTING' })).toBe('IMAP · syncing');
    expect(mailboxTag({ provider: 'IMAP', syncStatus: 'ERROR' })).toBe('IMAP · needs attention');
    expect(mailboxTag({ provider: null, syncStatus: null })).toBe('Demo');
  });
});
