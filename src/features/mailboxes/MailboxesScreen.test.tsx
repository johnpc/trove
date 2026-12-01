import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { makeMessage } from '../../test/fixtures';

vi.mock('../settings/mailboxApi', () => ({
  useMailboxes: () => ({
    data: [
      { id: 'a', displayName: 'Personal', color: '#123' },
      { id: 'b', displayName: 'Work', color: null },
    ],
  }),
}));
vi.mock('../inbox/inboxApi', () => ({
  useInboxMessages: () => ({
    data: [
      makeMessage({ mailboxId: 'a', read: false }),
      makeMessage({ mailboxId: 'b', read: true }),
    ],
  }),
}));
vi.mock('../inbox/folderApi', () => ({
  useFolders: () => ({ data: [{ mailboxId: 'b', externalId: 'Projects', name: 'Projects' }] }),
}));

import { MailboxesScreen } from './MailboxesScreen';

describe('MailboxesScreen', () => {
  it('lists All Inboxes, each mailbox, the Archive, then folders under their mailbox', () => {
    render(
      <MemoryRouter>
        <MailboxesScreen />
      </MemoryRouter>,
    );
    const all = screen.getByTestId('tab-mail');
    expect(all).toHaveTextContent('All Inboxes');
    expect(all).toHaveTextContent('1'); // one unread
    expect(all).toHaveAttribute('router-link', '/inbox');
    expect(screen.getByTestId('mailboxes-mailbox-a')).toHaveAttribute(
      'router-link',
      '/inbox?mailbox=a',
    );
    expect(screen.getByTestId('mailboxes-archive')).toHaveAttribute('router-link', '/archive');
    expect(screen.getByTestId('mailboxes-folder-b-Projects')).toHaveAttribute(
      'router-link',
      '/folder/b/Projects',
    );
    // The way to You, and to a new message, from this screen.
    expect(screen.getByTestId('tab-you')).toHaveAttribute('router-link', '/settings');
    expect(screen.getByTestId('open-compose')).toHaveAttribute('router-link', '/compose');
  });
});
