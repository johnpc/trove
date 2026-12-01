import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const rail = vi.hoisted(() => ({ value: false }));
vi.mock('./useWideLayout', () => ({
  useRailLayout: () => rail.value,
  useWideLayout: () => false,
}));
vi.mock('../inbox/Inbox', () => ({ Inbox: () => <div data-testid="inbox" /> }));
vi.mock('../mailboxes/MailboxesScreen', () => ({
  MailboxesScreen: () => <div data-testid="mailboxes" />,
}));

import { Home, MailboxesRoute } from './Home';

describe('Home', () => {
  it('a launch resumes where the person left off, once', () => {
    sessionStorage.clear();
    localStorage.setItem('trove.lastScreen', '/inbox?mailbox=b');
    render(
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/inbox" element={<div data-testid="resumed" />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByTestId('resumed')).toBeInTheDocument();
    // Back to "/" later in the same launch: the root itself, not a bounce forward.
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('mailboxes')).toBeInTheDocument();
    localStorage.clear();
  });

  it('a phone opens on Mailboxes; a screen with a sidebar opens on the inbox', () => {
    const { unmount } = render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('mailboxes')).toBeInTheDocument();
    unmount();
    rail.value = true;
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('inbox')).toBeInTheDocument();
    rail.value = false;
  });

  it('/mailboxes beside a sidebar is redundant and goes to the inbox', () => {
    rail.value = true;
    render(
      <MemoryRouter initialEntries={['/mailboxes']}>
        <Routes>
          <Route path="/mailboxes" element={<MailboxesRoute />} />
          <Route path="/inbox" element={<div data-testid="landed" />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByTestId('landed')).toBeInTheDocument();
    rail.value = false;
  });
});
