import { render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const m = vi.hoisted(() => ({
  consume: vi.fn(),
  exchange: vi.fn(),
  refresh: vi.fn(async () => {}),
  toast: vi.fn(),
}));
vi.mock('./webSocial', () => ({ consumeGoogleCallback: m.consume }));
vi.mock('./tokenSignIn', () => ({ signInWithIdToken: m.exchange }));
vi.mock('./useAuth', () => ({ useAuth: () => ({ refresh: m.refresh }) }));
vi.mock('../shell/toastBus', () => ({ showToast: m.toast }));

import { AuthCallback } from './AuthCallback';

// StrictMode double-invokes effects, like the router does in production.
const mount = () =>
  render(
    <StrictMode>
      <MemoryRouter initialEntries={['/auth/callback#id_token=x&state=s']}>
        <Routes>
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/inbox" element={<p>inbox</p>} />
          <Route path="/signin" element={<p>signin</p>} />
        </Routes>
      </MemoryRouter>
    </StrictMode>,
  );

describe('AuthCallback', () => {
  beforeEach(() => {
    m.consume.mockReset();
    m.exchange.mockReset();
    m.toast.mockReset();
  });
  it('exchanges the token, refreshes the session and lands in the inbox', async () => {
    m.consume.mockReturnValue({ provider: 'google', token: 'x', email: 'a@b.c' });
    m.exchange.mockResolvedValue(undefined);
    mount();
    expect(screen.getByTestId('auth-callback')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('inbox')).toBeInTheDocument());
    expect(m.refresh).toHaveBeenCalled();
    expect(m.consume).toHaveBeenCalledTimes(1);
  });
  it('goes back to sign-in with a toast when the exchange fails, or silently when the URL is not ours', async () => {
    m.consume.mockReturnValue({ provider: 'google', token: 'x', email: 'a@b.c' });
    m.exchange.mockRejectedValue(new Error('Incorrect username or password.'));
    mount();
    await waitFor(() => expect(screen.getByText('signin')).toBeInTheDocument());
    expect(m.toast).toHaveBeenCalledWith('Incorrect username or password.');
    m.consume.mockReturnValue(null);
    mount();
    await waitFor(() => expect(screen.getAllByText('signin').length).toBeGreaterThan(0));
  });
});
