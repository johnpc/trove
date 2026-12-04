import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { MessageRow } from './MessageRow';

const renderRow = (props: Partial<Parameters<typeof MessageRow>[0]> = {}) => {
  const base = {
    message: makeMessage(),
    status: 'fresh' as const,
    known: false,
    href: '/mail/m1',
    observe: vi.fn(),
    onOpen: vi.fn(),
    onToggleKept: vi.fn(),
    onArchive: vi.fn(),
    onToggleRead: vi.fn(),
  };
  const all = { ...base, ...props };
  render(
    <MemoryRouter>
      <MessageRow {...all} />
    </MemoryRouter>,
  );
  return all;
};

describe('MessageRow', () => {
  it('renders sender, subject, and hands its element to the observer', () => {
    const p = renderRow({ message: makeMessage({ fromName: 'Mom', subject: 'Photos' }) });
    expect(screen.getByTestId('row-from')).toHaveTextContent('Mom');
    expect(screen.getByTestId('row-subject')).toHaveTextContent('Photos');
    expect(p.observe).toHaveBeenCalled();
    expect(screen.getByTestId('message-row')).toHaveClass('row--fresh');
    expect(screen.getByTestId('message-row')).toHaveClass('row--unread');
  });

  it('a seen row keeps every line (it dims, it does not shrink); read mail loses the unread mark', () => {
    renderRow({ message: makeMessage({ snippet: 'preview text', read: true }), status: 'seen' });
    const row = screen.getByTestId('message-row');
    expect(row).toHaveClass('row--seen');
    expect(row).not.toHaveClass('row--unread');
    expect(screen.getByText('preview text')).toBeInTheDocument();
    expect(screen.getByTestId('row-keep').getAttribute('aria-label')).toMatch(/^Keep /);
    expect(screen.getByTestId('message-row')).not.toHaveTextContent('Kept');
  });

  it('shows a stored preview decoded, and none for a sender\'s literal "undefined"', () => {
    renderRow({ message: makeMessage({ snippet: 'Hi John, I&#39;m Sarah' }) });
    expect(screen.getByText("Hi John, I'm Sarah")).toBeInTheDocument();
    cleanup();
    renderRow({ message: makeMessage({ snippet: 'undefined' }) });
    expect(screen.getByTestId('message-row')).not.toHaveTextContent('undefined');
  });

  it('explains a default keep from a known sender', () => {
    renderRow({ message: makeMessage({ kept: true }), status: 'kept', known: true });
    // No caption (a growing row moves under the thumb); assistive tech still hears why.
    expect(screen.getByTestId('message-row')).toHaveTextContent('you have emailed them');
    expect(screen.getByTestId('message-row')).toHaveClass('row--kept');
  });

  it('the hover Archive button archives without opening the row', () => {
    const p = renderRow();
    fireEvent.click(screen.getByTestId('row-hover-archive'));
    expect(p.onArchive).toHaveBeenCalledWith(p.message.id);
    renderRow({ status: 'archived' });
    expect(screen.getAllByTestId('row-hover-archive')).toHaveLength(1);
  });

  it('keep button + sliding options call back with the id', () => {
    const m = makeMessage({ kept: true });
    const p = renderRow({ message: m, status: 'kept' });
    fireEvent.click(screen.getByTestId('row-keep'));
    expect(p.onToggleKept).toHaveBeenCalledWith(m.id);
    fireEvent.click(screen.getByTestId('row-keep-option'));
    expect(p.onToggleKept).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId('row-keep-option')).toHaveTextContent('Unkeep');
    fireEvent.click(screen.getByTestId('row-archive-option'));
    expect(p.onArchive).toHaveBeenCalledWith(m.id);
  });

  it("the left swipe also offers the read state, with Archive at the thumb's edge", () => {
    const m = makeMessage({ read: true });
    const p = renderRow({ message: m });
    const options = screen.getByTestId('row-read-option').parentElement;
    expect([...(options?.children ?? [])].map((e) => e.getAttribute('data-testid'))).toEqual([
      'row-read-option',
      'row-archive-option',
    ]);
    expect(screen.getByTestId('row-read-option')).toHaveTextContent('Unread');
    fireEvent.click(screen.getByTestId('row-read-option'));
    expect(p.onToggleRead).toHaveBeenCalledWith(m.id);
    // An unread row offers the other direction.
    renderRow({ message: makeMessage({ read: false }) });
    expect(screen.getAllByTestId('row-read-option')[1]).toHaveTextContent('Read');
  });
});
