import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { MailboxRecord } from '../../lib/dataClient';

const mailboxes = vi.hoisted(() => ({
  data: undefined as MailboxRecord[] | undefined,
  isSuccess: false,
  isLoading: false,
  isError: false,
  refetch: vi.fn(),
}));
vi.mock('../settings/mailboxApi', () => ({ useMailboxes: () => mailboxes }));
vi.mock('../inbox/folderApi', async (orig) => ({
  ...(await orig<typeof import('../inbox/folderApi')>()),
  useFolders: () => ({
    data: [{ id: 'f1', mailboxId: 'mb', externalId: 'Receipts', name: 'Receipts' }],
  }),
}));
vi.mock('./useGmailConnect', () => ({
  useGmailConnect: () => ({ start: vi.fn(), busy: false, error: null }),
}));
vi.mock('./connectApi', () => ({
  useRemoveMailbox: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock('./useNuke', () => ({
  useNuke: () => ({
    state: { status: 'picking', preset: 'week', date: null },
    cutoff: '2026-11-23T00:00:00Z',
    summary: { count: 0, keptStays: 0 },
    count: 0,
    setPreset: vi.fn(),
    setDate: vi.fn(),
    ask: vi.fn(),
    cancel: vi.fn(),
    confirm: vi.fn(),
  }),
}));

import { MailboxPage } from './MailboxPage';

const mount = () =>
  render(
    <MemoryRouter initialEntries={['/mailboxes/mb']}>
      <Routes>
        <Route path="/mailboxes/:id" element={<MailboxPage />} />
      </Routes>
    </MemoryRouter>,
  );

const mailbox = (over: Partial<MailboxRecord> = {}) =>
  ({
    id: 'mb',
    displayName: 'Personal',
    address: 'a@b.com',
    provider: 'DEMO',
    ...over,
  }) as MailboxRecord;

describe('MailboxPage', () => {
  beforeEach(() => {
    mailboxes.isLoading = false;
    mailboxes.isError = false;
    mailboxes.isSuccess = true;
  });

  it('shows the mailbox facts and its clean-up', () => {
    mailboxes.data = [
      mailbox({
        provider: 'IMAP',
        syncStatus: 'ERROR',
        syncError: 'Password rejected',
        lastSyncedAt: '2026-11-29T10:00:00Z',
      }),
    ];
    mount();
    expect(screen.getByTestId('screen-title')).toHaveTextContent('Personal');
    expect(screen.getByTestId('mailbox-address')).toHaveTextContent('a@b.com');
    expect(screen.getByText('Last synced')).toBeInTheDocument();
    expect(screen.getByTestId('mailbox-sync-error')).toHaveTextContent('Password rejected');
    expect(screen.getByTestId('mailbox-reconnect')).toHaveTextContent('Reconnect');
    expect(screen.getByTestId('nuke-panel')).toBeInTheDocument();
    const folder = screen.getByTestId('folder-row') as HTMLElement & { routerLink?: string };
    expect(folder).toHaveTextContent('Receipts');
    expect(folder.routerLink).toBe('/folder/mb/Receipts');
  });

  it('says so when the mailbox is gone, and shows loading / error states', () => {
    mailboxes.data = [];
    mount();
    expect(screen.getByText('No such mailbox')).toBeInTheDocument();
    mailboxes.isSuccess = false;
    mailboxes.isLoading = true;
    mount();
    expect(screen.getAllByTestId('load-loading').length).toBeGreaterThan(0);
    mailboxes.isLoading = false;
    mailboxes.isError = true;
    mount();
    screen.getByTestId('load-retry').click();
    expect(mailboxes.refetch).toHaveBeenCalled();
  });
});
