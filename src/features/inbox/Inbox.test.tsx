import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';

function Probe() {
  const navigate = useNavigate();
  return (
    <>
      <div data-testid="probe">{useLocation().search}</div>
      <button onClick={() => navigate('/inbox?m=m1')}>go</button>
    </>
  );
}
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
vi.mock('./useInbox', () => ({
  useInbox: () => inbox,
  useFolderRoute: () => ({ mailboxId: '', folderId: '' }),
}));
vi.mock('./knownSendersApi', () => ({
  useKnownAddresses: () => new Set(['priya@acme-widgets.demo']),
}));
vi.mock('./useSeenObserver', () => ({ useSeenObserver: () => vi.fn() }));
vi.mock('./folderApi', () => ({
  useFolders: () => ({
    data: [{ id: 'f1', mailboxId: 'mb1', externalId: 'Receipts', name: 'Receipts' }],
  }),
}));
const mailboxes = vi.hoisted(() => ({ data: [] as { id: string; displayName: string }[] }));
vi.mock('../settings/mailboxApi', () => ({ useMailboxes: () => mailboxes }));
const filter = vi.hoisted(() => ({ selected: null as string | null, select: vi.fn() }));
vi.mock('./useMailboxFilter', () => ({ useMailboxFilter: () => filter }));
const wide = vi.hoisted(() => ({ value: false }));
vi.mock('../shell/useWideLayout', () => ({
  useWideLayout: () => wide.value,
  useRailLayout: () => false,
}));
vi.mock('../compose/ComposePane', () => ({
  ComposePane: () => <div data-testid="compose-pane">draft</div>,
}));
vi.mock('./ReadingPane', () => ({
  ReadingPane: ({ id, status }: { id: string | null; status: string | null }) => (
    <div data-testid="reading-pane">
      {id}:{status}
    </div>
  ),
}));
vi.mock('../shell/Sidebar', () => ({ Sidebar: () => null }));

import { Inbox } from './Inbox';

// Select mode's verbs are real optimistic mutations, so the screen needs a
// client even though every read here is mocked.
const renderInbox = (mode?: 'inbox' | 'archive') =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <Inbox mode={mode} />
      </MemoryRouter>
    </QueryClientProvider>,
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
    // The phone's bottom bar: filter, search, compose.
    expect(screen.getByTestId('list-filter')).toBeInTheDocument();
    expect(screen.getByTestId('open-compose')).toHaveAttribute('router-link', '/compose');
    const kept = screen.getAllByTestId('message-row')[1];
    expect(kept).toHaveClass('row--kept');
    expect(kept).toHaveTextContent('you have emailed them');
  });

  it('wide screens open rows beside the list: ?m= links, a selected row, the pane', () => {
    wide.value = true;
    const m = makeMessage();
    inbox.messages = [m];
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={[`/inbox?mailbox=a&m=${m.id}`]}>
          <Inbox />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.getByTestId('reading-pane')).toHaveTextContent(`${m.id}:seen`);
    expect(screen.getByTestId('message-row')).toHaveClass('row--selected');
    const item = screen.getByTestId('message-row').querySelector('ion-item') as HTMLElement & {
      routerLink?: string;
    };
    expect(item.routerLink).toBe(`/inbox?mailbox=a&m=${m.id}`);
    wide.value = false;
  });

  it('wide screens compose in the pane when the URL says so, list still beside it', () => {
    wide.value = true;
    inbox.messages = [makeMessage()];
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/inbox?compose=1&mode=new']}>
          <Inbox />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.getByTestId('compose-pane')).toBeInTheDocument();
    expect(screen.queryByTestId('reading-pane')).toBeNull();
    expect(screen.getByTestId('message-row')).toBeInTheDocument();
    wide.value = false;
  });

  it('a narrow screen has no pane: ?compose=1 goes to the compose page with the draft params', () => {
    wide.value = false;
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/inbox?mailbox=a&compose=1&mode=reply&quote=q1']}>
          <Routes>
            <Route path="/inbox" element={<Inbox />} />
            <Route path="/compose" element={<Probe />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.getByTestId('probe')).toHaveTextContent('?mode=reply&quote=q1');
  });

  it('a page mounted for another route (the hidden Archive) never closes the selection', () => {
    wide.value = true;
    inbox.messages = []; // the archive list does not hold the open inbox message
    inbox.status = 'empty';
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/archive']}>
          <Routes>
            <Route path="*" element={<Inbox mode="archive" />} />
          </Routes>
          <Probe />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    fireEvent.click(screen.getByText('go')); // the user opens /inbox?m=m1; this page stays mounted
    expect(screen.getByTestId('probe')).toHaveTextContent('?m=m1');
    wide.value = false;
  });

  it('the current page closes the pane when the open message leaves its list', () => {
    wide.value = true;
    inbox.messages = [];
    inbox.status = 'empty';
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/inbox?m=m1']}>
          <Routes>
            <Route path="*" element={<Inbox />} />
          </Routes>
          <Probe />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.getByTestId('probe')).toHaveTextContent('');
    wide.value = false;
  });

  it('shows the clear-inbox empty state', () => {
    inbox.status = 'empty';
    renderInbox();
    expect(screen.getByTestId('load-empty')).toHaveTextContent('Inbox clear');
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

  it('the phone title is the mailbox, "All Inboxes" when every mailbox is in the list', () => {
    inbox.messages = [];
    inbox.status = 'empty';
    mailboxes.data = [
      { id: 'a', displayName: 'Personal' },
      { id: 'b', displayName: 'Work' },
    ];
    const { unmount } = renderInbox();
    expect(screen.getByTestId('screen-title')).toHaveTextContent('All Inboxes');
    // The search field waits for the Search button.
    expect(screen.queryByTestId('inbox-search')).toBeNull();
    fireEvent.click(screen.getByTestId('list-search'));
    expect(screen.getByTestId('inbox-search')).toBeInTheDocument();
    unmount();
    filter.selected = 'b';
    renderInbox();
    expect(screen.getByTestId('screen-title')).toHaveTextContent('Work');
    filter.selected = null;
  });
});
