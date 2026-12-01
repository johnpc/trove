import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { MailboxRecord } from '../../lib/dataClient';

const settings = vi.hoisted(() => ({
  email: 'a@b.com',
  signOut: vi.fn(),
  mailboxes: {
    data: undefined as MailboxRecord[] | undefined,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  },
}));
vi.mock('./useSettings', () => ({ useSettings: () => settings }));
vi.mock('../theme/useTheme', () => ({
  useTheme: () => ({ preference: 'system', setPreference: vi.fn() }),
}));

vi.mock('../mailboxes/useGmailConnect', () => ({
  useGmailConnect: () => ({ start: vi.fn(), busy: false, error: null }),
}));
vi.mock('./DeleteAccount', () => ({
  DeleteAccount: ({ email }: { email: string }) => (
    <div data-testid="settings-delete-account">{email}</div>
  ),
}));
import { Settings } from './Settings';

const mailbox = (over: Partial<MailboxRecord>) =>
  ({
    id: 'mb',
    displayName: 'Personal',
    address: 'a@b.com',
    provider: 'DEMO',
    ...over,
  }) as MailboxRecord;

describe('Settings', () => {
  beforeEach(() => {
    settings.mailboxes = { data: undefined, isLoading: false, isError: false, refetch: vi.fn() };
  });

  it('shows the account, mailboxes with provider labels, and signs out', () => {
    settings.mailboxes.data = [
      mailbox({}),
      mailbox({ id: 'w', displayName: 'Work', provider: 'GMAIL' }),
    ];
    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('settings-email')).toHaveTextContent('a@b.com');
    expect(screen.getAllByTestId('mailbox-row')).toHaveLength(2);
    expect(screen.getByText('Gmail')).toBeInTheDocument();
    expect(screen.getByText('Demo')).toBeInTheDocument();
    expect(screen.getByTestId('mailbox-connect-gmail')).toHaveTextContent('Connect Gmail');
    expect(screen.getByTestId('mailbox-connect-imap')).toHaveAttribute(
      'router-link',
      '/connect/imap',
    );
    expect(screen.getByTestId('theme-picker')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('settings-signout'));
    expect(settings.signOut).toHaveBeenCalled();
    expect(screen.getByTestId('settings-delete-account')).toHaveTextContent('a@b.com');
    // The phone's way back is Apple Mail's: "‹ Mailboxes".
    expect(screen.getByText('Mailboxes')).toBeInTheDocument();
  });

  it('shows the empty and retry states for mailboxes', () => {
    settings.mailboxes.data = [];
    const { unmount } = render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('mailbox-empty')).toHaveTextContent('No mailboxes yet');
    expect(screen.getByTestId('mailbox-connect-gmail')).toBeInTheDocument();
    unmount();
    settings.mailboxes.isError = true;
    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByTestId('load-retry'));
    expect(settings.mailboxes.refetch).toHaveBeenCalled();
  });
});
