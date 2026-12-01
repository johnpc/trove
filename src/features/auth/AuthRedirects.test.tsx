import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';

const auth = vi.hoisted(() => ({ status: 'loading' as string }));
vi.mock('./useAuth', () => ({ useAuth: () => auth }));

import { AuthRedirects } from './AuthRedirects';

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}
const at = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthRedirects />
      <Routes>
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  );

describe('AuthRedirects', () => {
  it('moves a signed-in user off the welcome screen', () => {
    auth.status = 'authenticated';
    at('/welcome');
    // jsdom has no sidebar width, so this is the phone: Mailboxes first.
    expect(screen.getByTestId('where')).toHaveTextContent('/mailboxes');
  });

  it('never navigates a launch at the root (boot resumes before the router), and sign-out forgets the screen', () => {
    localStorage.setItem('trove.lastScreen', '/inbox?mailbox=b');
    auth.status = 'authenticated';
    const first = at('/');
    // A navigation here is the one Ionic dropped in the native shell.
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/$/);
    first.unmount();
    auth.status = 'unauthenticated';
    at('/welcome');
    expect(localStorage.getItem('trove.lastScreen')).toBeNull();
  });

  it('a session that ends on a protected screen goes to welcome; a signed-out launch stays put', () => {
    auth.status = 'authenticated';
    const { rerender } = at('/settings');
    expect(screen.getByTestId('where')).toHaveTextContent('/settings');
    auth.status = 'unauthenticated';
    rerender(
      <MemoryRouter initialEntries={['/settings']}>
        <AuthRedirects />
        <Routes>
          <Route path="*" element={<Where />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByTestId('where')).toHaveTextContent('/welcome');
  });

  it('never moves a signed-out user (protected screens render welcome in place)', () => {
    auth.status = 'unauthenticated';
    at('/mail/abc');
    expect(screen.getByTestId('where')).toHaveTextContent('/mail/abc');
  });

  it('leaves agreeing URLs and the loading state alone', () => {
    auth.status = 'loading';
    at('/inbox');
    expect(screen.getByTestId('where')).toHaveTextContent('/inbox');
    auth.status = 'unauthenticated';
    const { unmount } = at('/signup');
    expect(screen.getAllByTestId('where').pop()).toHaveTextContent('/signup');
    unmount();
  });
});
