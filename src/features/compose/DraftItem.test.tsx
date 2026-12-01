import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { DraftItem } from './DraftItem';
import type { SavedDraft } from './draftStore';

const saved: SavedDraft = {
  key: 'k1',
  search: 'draft=k1',
  savedAt: '2026-12-01T10:00:00.000Z',
  draft: {
    kind: 'new',
    mailboxId: 'mb',
    to: 'a@b.co',
    cc: '',
    bcc: '',
    attachments: '',
    subject: 'Half a thought',
    body: 'the first line',
    inReplyTo: null,
    threadId: null,
    references: null,
  },
};

const mount = (onDelete = vi.fn()) => {
  render(
    <MemoryRouter>
      <DraftItem d={saved} href="/compose?draft=k1" selected={false} onDelete={onDelete} />
    </MemoryRouter>,
  );
  return onDelete;
};

describe('DraftItem', () => {
  it('says who it is to, its subject and the first line typed', () => {
    mount();
    const row = screen.getByTestId('draft-row');
    expect(row).toHaveTextContent('To: a@b.co');
    expect(row).toHaveTextContent('Half a thought');
    expect(row).toHaveTextContent('the first line');
  });

  it('deletes from the bin in the lane, without following the row', () => {
    const onDelete = mount();
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    fireEvent(screen.getByTestId('draft-delete'), click);
    expect(onDelete).toHaveBeenCalledWith('k1');
    // The row underneath is a link: a bin that also opened the draft it just
    // deleted would be two actions on one tap.
    expect(click.defaultPrevented).toBe(true);
  });

  it('points where it was told, and reads as open only when it is', () => {
    const { rerender } = render(
      <MemoryRouter>
        <DraftItem d={saved} href="/drafts?draft=k1&compose=1" selected onDelete={vi.fn()} />
      </MemoryRouter>,
    );
    const row = screen.getByTestId('draft-row');
    expect(row.querySelector('ion-item')).toHaveAttribute(
      'router-link',
      '/drafts?draft=k1&compose=1',
    );
    expect(row).toHaveClass('row--selected');
    expect(row).toHaveAttribute('aria-current', 'true');
    rerender(
      <MemoryRouter>
        <DraftItem d={saved} href="/compose?draft=k1" selected={false} onDelete={vi.fn()} />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('draft-row')).not.toHaveClass('row--selected');
  });

  it('deletes from the left swipe too', () => {
    const onDelete = mount();
    fireEvent.click(screen.getByTestId('draft-delete-option'));
    expect(onDelete).toHaveBeenCalledWith('k1');
  });
});
