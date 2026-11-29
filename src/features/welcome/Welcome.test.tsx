import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';

const auth = vi.hoisted(() => ({ status: 'unauthenticated' as string }));
vi.mock('../auth/useAuth', () => ({ useAuth: () => auth }));

import { Welcome } from './Welcome';

const renderWelcome = () =>
  render(
    <MemoryRouter initialEntries={['/welcome']}>
      <Routes>
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/inbox" element={<p>inbox</p>} />
      </Routes>
    </MemoryRouter>,
  );

describe('Welcome', () => {
  it('pitches the app and links to sign in / sign up', () => {
    auth.status = 'unauthenticated';
    renderWelcome();
    expect(screen.getByTestId('welcome')).toHaveTextContent('Email that clears itself.');
    expect(screen.getByTestId('welcome-signin')).toHaveAttribute('href', '/signin');
    expect(screen.getByTestId('welcome-signup')).toHaveAttribute('href', '/signup');
  });

  it('sends signed-in users straight to the inbox', () => {
    auth.status = 'authenticated';
    renderWelcome();
    expect(screen.getByText('inbox')).toBeInTheDocument();
  });
});
