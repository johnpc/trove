import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import type { MailboxRecord } from '../../lib/dataClient';

const mailboxes = vi.hoisted(() => ({
  data: undefined as MailboxRecord[] | undefined,
  isSuccess: false,
}));
vi.mock('../settings/mailboxApi', () => ({ useMailboxes: () => mailboxes }));
vi.mock('./useNuke', () => ({
  useNuke: () => ({
    state: { status: 'picking', preset: 'week', date: null },
    cutoff: '2026-11-23T00:00:00Z',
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

describe('MailboxPage', () => {
  it('shows the mailbox and its clean-up', () => {
    mailboxes.data = [
      { id: 'mb', displayName: 'Personal', address: 'a@b.com', provider: 'DEMO' } as MailboxRecord,
    ];
    mailboxes.isSuccess = true;
    mount();
    expect(screen.getByTestId('screen-title')).toHaveTextContent('Personal');
    expect(screen.getByTestId('mailbox-address')).toHaveTextContent('a@b.com');
    expect(screen.getByTestId('nuke-panel')).toBeInTheDocument();
  });

  it('says so when the mailbox is gone', () => {
    mailboxes.data = [];
    mailboxes.isSuccess = true;
    mount();
    expect(screen.getByText('No such mailbox')).toBeInTheDocument();
  });
});
