import { describe, expect, it } from 'vitest';
import type { SavedDraft } from './draftStore';
import { draftCount, draftRow } from './draftRow';

const saved = (over: Partial<SavedDraft['draft']>): SavedDraft => ({
  key: 'k',
  search: 'draft=k',
  savedAt: '2026-12-01T10:00:00Z',
  draft: {
    kind: 'reply',
    mailboxId: 'mb',
    to: '',
    cc: '',
    bcc: '',
    attachments: '',
    subject: '',
    body: '',
    inReplyTo: null,
    threadId: null,
    references: null,
    ...over,
  },
});

describe('draftRow', () => {
  it('names the recipient and subject, or says they are missing', () => {
    expect(draftRow(saved({}))).toEqual({
      to: 'No recipient',
      subject: '(no subject)',
      preview: 'Nothing written yet',
    });
    expect(draftRow(saved({ to: 'a@b.co', subject: 'Hi' }))).toMatchObject({
      to: 'To: a@b.co',
      subject: 'Hi',
    });
  });
  it('previews the first line the writer typed, never the quote', () => {
    const body =
      '\n\nThanks, see you then.\n\nOn Sun, Mom <m@x> wrote:\n> Finally got the pictures';
    expect(draftRow(saved({ body })).preview).toBe('Thanks, see you then.');
    const untouched = 'On Sun, Mom <m@x> wrote:\n> Finally got the pictures\n>';
    expect(draftRow(saved({ body: untouched })).preview).toBe('Nothing written yet');
  });
});

describe('draftCount', () => {
  it('counts drafts in words, singular at one', () => {
    expect(draftCount(1)).toBe('1 draft');
    expect(draftCount(4)).toBe('4 drafts');
    expect(draftCount(0)).toBe('0 drafts');
  });
});
