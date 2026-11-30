import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';

vi.mock('../inbox/inboxApi', () => ({
  useInboxMessages: () => ({ data: [{ mailboxId: 'a', read: false }] }),
}));
vi.mock('../inbox/folderApi', () => ({
  useFolders: () => ({
    data: [{ id: 'f1', mailboxId: 'a', externalId: 'Label_1', name: 'Receipts' }],
  }),
}));
vi.mock('../settings/mailboxApi', () => ({
  useMailboxes: () => ({ data: [{ id: 'a', displayName: 'Personal', color: '#123456' }] }),
}));
const wide = vi.hoisted(() => ({ value: true }));
vi.mock('./useWideLayout', () => ({ useRailLayout: () => wide.value }));
import { Sidebar } from './Sidebar';

describe('Sidebar', () => {
  it('lists Inbox, Archive, mailboxes and You, marking the current one', () => {
    render(
      <MemoryRouter initialEntries={['/inbox?mailbox=a']}>
        <Sidebar />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('side-inbox')).not.toHaveAttribute('aria-current');
    expect(screen.getByTestId('side-mailbox-a')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('side-mailbox-a')).toHaveTextContent('Personal');
    expect(screen.getByTestId('side-archive')).toHaveTextContent('Archive');
    expect(screen.getByTestId('side-you')).toHaveTextContent('You');
    expect(screen.getByTestId('side-inbox')).toHaveTextContent('1');
    // The mailbox's folders follow it, linking to the folder view.
    const folder = screen.getByTestId('side-folder-a-Label_1') as HTMLElement & {
      routerLink?: string;
    };
    expect(folder).toHaveTextContent('Receipts');
    expect(folder.routerLink).toBe('/folder/a/Label_1');
  });

  it('renders nothing on narrow screens', () => {
    wide.value = false;
    render(
      <MemoryRouter>
        <Sidebar />
      </MemoryRouter>,
    );
    expect(screen.queryByTestId('sidebar')).toBeNull();
    wide.value = true;
  });
});
