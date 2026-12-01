import { renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDraftsScreen } from './useDraftsScreen';
import { saveDraft } from './draftStore';

let wide = true;
vi.mock('../shell/useWideLayout', () => ({
  useWideLayout: () => wide,
  useRailLayout: () => wide,
}));

const at = (url: string) =>
  renderHook(() => useDraftsScreen(), {
    wrapper: ({ children }) => <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>,
  });

describe('useDraftsScreen', () => {
  beforeEach(() => {
    localStorage.clear();
    wide = true;
  });

  it('opens a draft in the pane on a wide screen, and marks its row', () => {
    const { result } = at('/drafts?draft=k1&compose=1');
    expect(result.current.open).toBe(true);
    // Keyed by every param that seeds the draft, the way the store keys it.
    expect(result.current.selected).toBe('draft=k1&mode=&quote=&to=&subject=');
    expect(result.current.pageFor).toBeNull();
    expect(result.current.hrefFor('draft=k2')).toBe('/drafts?draft=k2&compose=1');
  });

  it('sets compose=1 rather than appending it', () => {
    // A draft last written in the pane has compose=1 in its stored search.
    const { result } = at('/drafts');
    expect(result.current.hrefFor('draft=k2&compose=1')).toBe('/drafts?draft=k2&compose=1');
    wide = false;
    const phone = at('/drafts');
    expect(phone.result.current.hrefFor('draft=k2&compose=1')).toBe('/compose?draft=k2');
  });

  it('sends a row to its own page on a phone', () => {
    wide = false;
    const { result } = at('/drafts');
    expect(result.current.hrefFor('draft=k2')).toBe('/compose?draft=k2');
    expect(result.current.open).toBe(false);
    expect(result.current.selected).toBeNull();
  });

  it('moves a pane draft to its own page when the pane goes away', () => {
    wide = false;
    const { result } = at('/drafts?draft=k1&compose=1&mode=reply');
    // A window narrowed under an open draft: the pane it lives in no longer
    // exists, so the draft takes the page rather than vanishing.
    expect(result.current.pageFor).toBe('/compose?draft=k1&mode=reply');
  });

  it('marks the row of the draft the pane is writing, by its stored key', () => {
    // The store keys a draft by its whole seed, so a reply's row only matches
    // when the mode and quote match too — the bare id is not its identity.
    saveDraft('draft=k1&mode=reply&quote=m9&to=&subject=', 'draft=k1&mode=reply&quote=m9', draft());
    const { result } = at('/drafts?draft=k1&mode=reply&quote=m9&compose=1');
    expect(result.current.selected).toBe(result.current.drafts[0].key);
  });

  it('lists what is saved, newest first', () => {
    saveDraft('a', 'draft=a', draft(), new Date('2026-12-01T09:00:00Z'));
    saveDraft('b', 'draft=b', draft(), new Date('2026-12-01T10:00:00Z'));
    const { result } = at('/drafts');
    expect(result.current.drafts.map((d) => d.key)).toEqual(['b', 'a']);
  });
});

const draft = () => ({
  kind: 'new' as const,
  mailboxId: 'mb',
  to: 'a@b.co',
  cc: '',
  bcc: '',
  attachments: '',
  subject: 'Hi',
  body: 'there',
  inReplyTo: null,
  threadId: null,
  references: null,
});
