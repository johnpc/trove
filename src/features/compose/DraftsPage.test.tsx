import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DraftsPage } from './DraftsPage';
import { saveDraft } from './draftStore';

vi.mock('../shell/Sidebar', () => ({ Sidebar: () => null }));
vi.mock('../shell/useWideLayout', () => ({
  useRailLayout: () => false,
  useWideLayout: () => false,
}));

const mount = () =>
  render(
    <MemoryRouter initialEntries={['/drafts']}>
      <Routes>
        <Route path="*" element={<DraftsPage />} />
      </Routes>
    </MemoryRouter>,
  );
const draft = (subject: string, to = 'a@b.co') => ({
  kind: 'new' as const,
  mailboxId: 'mb',
  to,
  cc: '',
  bcc: '',
  attachments: '',
  subject,
  body: 'hello there',
  inReplyTo: null,
  threadId: null,
  references: null,
});

describe('DraftsPage', () => {
  beforeEach(() => localStorage.clear());

  it('says when there is nothing, lists drafts newest first, reopens one, deletes one', () => {
    const { unmount } = mount();
    expect(screen.getByTestId('drafts-empty')).toBeInTheDocument();
    unmount();
    saveDraft('a', 'draft=a', draft('Older'), new Date('2026-12-01T09:00:00Z'));
    saveDraft('b', 'draft=b&mode=reply&quote=m1', draft('Newer'), new Date('2026-12-01T10:00:00Z'));
    mount();
    const rows = screen.getAllByTestId('draft-row');
    expect(rows.map((r) => r.textContent)).toEqual([
      expect.stringContaining('Newer'),
      expect.stringContaining('Older'),
    ]);
    expect(rows[0]).toHaveTextContent('To: a@b.co');
    fireEvent.click(screen.getByLabelText('Delete draft Older'));
    expect(screen.getAllByTestId('draft-row')).toHaveLength(1);
    // The row is a link, like a message row: reopening it is a navigation the
    // browser owns, so what the row must get right is where it points.
    expect(screen.getByTestId('draft-row').querySelector('ion-item')).toHaveAttribute(
      'router-link',
      '/compose?draft=b&mode=reply&quote=m1',
    );
  });
});
