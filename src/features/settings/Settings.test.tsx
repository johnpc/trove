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
    expect(screen.getByTestId('mailbox-connect')).toHaveTextContent('Coming soon');
    expect(screen.getByTestId('theme-picker')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('settings-signout'));
    expect(settings.signOut).toHaveBeenCalled();
    expect(screen.getByTestId('tab-you')).toHaveAttribute('aria-current', 'page');
  });

  it('shows the empty and retry states for mailboxes', () => {
    settings.mailboxes.data = [];
    const { unmount } = render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('load-empty')).toHaveTextContent('No mailboxes yet');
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
