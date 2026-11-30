import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import type { InboxMessage } from './triage';

const inbox = vi.hoisted(() => ({
  messages: [] as InboxMessage[],
  pending: [] as InboxMessage[],
  status: 'ready' as 'loading' | 'error' | 'empty' | 'ready',
  refetch: vi.fn(),
  statusOf: (m: InboxMessage) => (m.kept ? ('kept' as const) : ('seen' as const)),
  restore: vi.fn(),
  markSeen: vi.fn(),
  toggleKept: vi.fn(),
  archive: vi.fn(),
  sweep: vi.fn(),
}));
vi.mock('./useInbox', () => ({ useInbox: () => inbox }));
vi.mock('./knownSendersApi', () => ({
  useKnownAddresses: () => new Set(['priya@acme-widgets.demo']),
}));
vi.mock('./useSeenObserver', () => ({ useSeenObserver: () => vi.fn() }));
const mailboxes = vi.hoisted(() => ({ data: [] as { id: string; displayName: string }[] }));
vi.mock('../settings/mailboxApi', () => ({ useMailboxes: () => mailboxes }));
const filter = vi.hoisted(() => ({ selected: null as string | null, select: vi.fn() }));
vi.mock('./useMailboxFilter', () => ({ useMailboxFilter: () => filter }));

import { Inbox } from './Inbox';

const renderInbox = (mode?: 'inbox' | 'kept' | 'archive') =>
  render(
    <MemoryRouter>
      <Inbox mode={mode} />
    </MemoryRouter>,
  );

describe('Inbox', () => {
  beforeEach(() => {
    inbox.messages = [];
    inbox.pending = [];
    inbox.status = 'ready';
  });

  it('renders rows, the sweep count, and the Mail tab', () => {
    const seen = makeMessage();
    inbox.messages = [seen, makeMessage({ kept: true })];
    inbox.pending = [seen];
    inbox.status = 'ready';
    renderInbox();
    expect(screen.getAllByTestId('message-row')).toHaveLength(2);
    expect(screen.getByTestId('sweep-count')).toHaveTextContent('1');
    expect(screen.getByTestId('tab-mail')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('row-kept-badge')).toHaveTextContent('you’ve emailed them');
  });

  it('shows the clear-inbox empty state', () => {
    inbox.status = 'empty';
    renderInbox();
    expect(screen.getByTestId('load-empty')).toHaveTextContent('Inbox clear');
  });

  it('kept mode has no sweep handle and its own empty copy', () => {
    inbox.status = 'empty';
    renderInbox('kept');
    expect(screen.queryByTestId('sweep-fab')).toBeNull();
    expect(screen.getByTestId('load-empty')).toHaveTextContent('Nothing kept yet');
    expect(screen.getByTestId('tab-kept')).toHaveAttribute('aria-current', 'page');
  });

  it('offers a retry on error', () => {
    inbox.status = 'error';
    renderInbox();
    screen.getByTestId('load-retry').click();
    expect(inbox.refetch).toHaveBeenCalled();
  });

  it('archive mode: back to inbox, Restore on rows, no sweep, no archive button', () => {
    const gone = makeMessage({ archivedAt: '2026-11-29T00:00:00Z' });
    inbox.messages = [gone];
    inbox.pending = [];
    inbox.status = 'ready';
    renderInbox('archive');
    expect(screen.getByText('Archive')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('row-restore'));
    expect(inbox.restore).toHaveBeenCalledWith(gone.id);
    expect(screen.queryByTestId('sweep-fab')).toBeNull();
    expect(screen.queryByTestId('open-archive')).toBeNull();
  });

  it('shows mailbox chips only with two or more mailboxes, and selects through the URL filter', () => {
    inbox.messages = [];
    inbox.status = 'empty';
    mailboxes.data = [{ id: 'a', displayName: 'Personal' }];
    const { unmount } = renderInbox();
    expect(screen.queryByTestId('mailbox-chips')).toBeNull();
    unmount();
    mailboxes.data = [
      { id: 'a', displayName: 'Personal' },
      { id: 'b', displayName: 'Work' },
    ];
    renderInbox();
    fireEvent.click(screen.getByTestId('chip-b'));
    expect(filter.select).toHaveBeenCalledWith('b');
    fireEvent.click(screen.getByTestId('chip-all'));
    expect(filter.select).toHaveBeenCalledWith(null);
    expect(screen.getByTestId('open-archive')).toHaveAttribute('router-link', '/archive');
  });
});
