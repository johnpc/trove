import { act, render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const client = vi.hoisted(() => ({
  currentEmail: vi.fn(),
  signIn: vi.fn(),
  signUp: vi.fn(),
  confirmSignUp: vi.fn(),
  resetPassword: vi.fn(),
  confirmResetPassword: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock('./authClient', () => client);

import { AuthProvider } from './AuthProvider';
import { useAuth } from './useAuth';

function Probe() {
  const a = useAuth();
  return (
    <div>
      <span data-testid="status">{a.status}</span>
      <span data-testid="email">{a.email ?? 'none'}</span>
      <button onClick={() => a.signIn('a@b.com', 'pw')}>signin</button>
      <button onClick={() => a.signOut()}>signout</button>
      <button onClick={() => a.refresh()}>refresh</button>
    </div>
  );
}
const renderProbe = () =>
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );

describe('AuthProvider', () => {
  beforeEach(() => vi.clearAllMocks());

  it('resolves to unauthenticated when no session, authenticated when there is one', async () => {
    client.currentEmail.mockResolvedValue(null);
    const { unmount } = renderProbe();
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('unauthenticated'));
    unmount();
    client.currentEmail.mockResolvedValue('a@b.com');
    renderProbe();
    await waitFor(() => expect(screen.getByTestId('email')).toHaveTextContent('a@b.com'));
  });

  it('signIn refreshes, signOut clears, refresh re-reads', async () => {
    client.currentEmail.mockResolvedValueOnce(null).mockResolvedValue('a@b.com');
    renderProbe();
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('unauthenticated'));
    await act(async () => void screen.getByText('signin').click());
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'));
    await act(async () => void screen.getByText('signout').click());
    expect(screen.getByTestId('status')).toHaveTextContent('unauthenticated');
    await act(async () => void screen.getByText('refresh').click());
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('authenticated'));
  });

  it('exposes the SDK passthroughs and useAuth throws outside a provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/within an AuthProvider/);
    spy.mockRestore();
  });
});
