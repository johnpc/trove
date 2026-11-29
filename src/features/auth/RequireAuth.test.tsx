import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';

const auth = vi.hoisted(() => ({ status: 'loading' as string }));
vi.mock('./useAuth', () => ({ useAuth: () => auth }));

import { RequireAuth } from './RequireAuth';

const renderGate = () =>
  render(
    <MemoryRouter initialEntries={['/inbox']}>
      <Routes>
        <Route
          path="/inbox"
          element={
            <RequireAuth>
              <p>secret</p>
            </RequireAuth>
          }
        />
        <Route path="/welcome" element={<p>welcome</p>} />
      </Routes>
    </MemoryRouter>,
  );

describe('RequireAuth', () => {
  it('shows a skeleton while the session resolves', () => {
    auth.status = 'loading';
    renderGate();
    expect(screen.getByTestId('auth-loading')).toBeInTheDocument();
  });

  it('redirects signed-out users to welcome', () => {
    auth.status = 'unauthenticated';
    renderGate();
    expect(screen.getByText('welcome')).toBeInTheDocument();
  });

  it('renders the screen for signed-in users', () => {
    auth.status = 'authenticated';
    renderGate();
    expect(screen.getByText('secret')).toBeInTheDocument();
  });
});
