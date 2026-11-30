import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

vi.mock('./features/auth/authClient', () => ({
  currentEmail: vi.fn().mockResolvedValue(null),
  signIn: vi.fn(),
  signUp: vi.fn(),
  confirmSignUp: vi.fn(),
  resetPassword: vi.fn(),
  confirmResetPassword: vi.fn(),
  signOut: vi.fn(),
  signInWithProvider: vi.fn(),
  onRedirectSignIn: vi.fn(() => () => {}),
}));
vi.mock('./lib/dataClient', () => ({
  dataClient: { models: {} },
  unwrap: (r: { data: null }) => r.data,
}));

import App from './App';

describe('App', () => {
  it('boots to the welcome screen for a signed-out visitor, without leaving the root URL', async () => {
    window.history.replaceState({}, '', '/');
    render(<App />);
    expect(await screen.findByTestId('welcome')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
  });
});
