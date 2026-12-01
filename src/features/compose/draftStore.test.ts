import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Draft } from './composeDraft';
import { dropDraft, listSaved, newDraftId, onDrafts, recallSaved, saveDraft } from './draftStore';

const draft = (subject: string): Draft => ({
  kind: 'new',
  mailboxId: 'mb',
  to: 'a@b.co',
  cc: '',
  bcc: '',
  attachments: '',
  subject,
  body: 'hi',
  inReplyTo: null,
  threadId: null,
  references: null,
});

describe('draftStore', () => {
  beforeEach(() => localStorage.clear());

  it('saves under a key, lists newest first, recalls and drops', () => {
    saveDraft('a', '?draft=a', draft('First'), new Date('2026-12-01T10:00:00Z'));
    saveDraft('b', 'draft=b', draft('Second'), new Date('2026-12-01T11:00:00Z'));
    expect(listSaved().map((d) => d.draft.subject)).toEqual(['Second', 'First']);
    expect(recallSaved('a')?.search).toBe('draft=a');
    expect(recallSaved('zz')).toBeNull();
    dropDraft('a');
    expect(listSaved().map((d) => d.key)).toEqual(['b']);
  });

  it('tells listeners about every change, and shrugs at junk in storage', () => {
    const heard = vi.fn();
    const off = onDrafts(heard);
    saveDraft('a', '', draft('x'));
    dropDraft('a');
    dropDraft('a'); // nothing to drop: nothing to say
    expect(heard).toHaveBeenCalledTimes(2);
    off();
    saveDraft('b', '', draft('y'));
    expect(heard).toHaveBeenCalledTimes(2);
    localStorage.setItem('trove.drafts', 'not json');
    expect(listSaved()).toEqual([]);
    localStorage.setItem('trove.drafts', '[]');
    expect(listSaved()).toEqual([]);
  });

  it('mints ids that differ', () => {
    expect(newDraftId()).not.toBe(newDraftId());
    expect(newDraftId()).toMatch(/^[a-z0-9]{6,8}$/);
  });
});
