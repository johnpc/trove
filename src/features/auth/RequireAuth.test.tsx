import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';

const auth = vi.hoisted(() => ({ status: 'loading' as string }));
vi.mock('./useAuth', () => ({ useAuth: () => auth }));

import { RequireAuth } from './RequireAuth';

const gate = () =>
  render(
    <MemoryRouter>
      <RequireAuth>
        <p>secret</p>
      </RequireAuth>
    </MemoryRouter>,
  );

describe('RequireAuth', () => {
  it('shows a skeleton while the session resolves', () => {
    auth.status = 'loading';
    gate();
    expect(screen.getByTestId('auth-loading')).toBeInTheDocument();
  });

  it('shows the welcome screen in place while signed out', () => {
    auth.status = 'unauthenticated';
    gate();
    expect(screen.getByTestId('welcome')).toBeInTheDocument();
    expect(screen.queryByText('secret')).toBeNull();
  });

  it('renders the screen for signed-in users', () => {
    auth.status = 'authenticated';
    gate();
    expect(screen.getByText('secret')).toBeInTheDocument();
  });
});
