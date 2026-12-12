import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import { Welcome } from './Welcome';

const social = vi.hoisted(() => ({
  providers: ['Apple', 'Google'],
  pick: vi.fn(),
  busy: false,
  error: null,
}));
vi.mock('../auth/useSocialSignIn', () => ({ useSocialSignIn: () => social }));

describe('Welcome', () => {
  it('pitches the app and links to sign in / sign up', () => {
    render(
      <MemoryRouter>
        <Welcome />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('welcome')).toHaveTextContent('Email that clears itself.');
    expect(screen.getByTestId('welcome-signin')).toHaveAttribute('href', '/signin');
    expect(screen.getByTestId('welcome-signup')).toHaveAttribute('href', '/signup');
    expect(screen.getByTestId('welcome-signin')).toHaveTextContent('Sign in with email');
    // Google's OAuth review reads this page: it must say what Trove is and link its policy.
    expect(screen.getByTestId('welcome')).toHaveTextContent(
      'Connect Gmail, iCloud or any IMAP mailbox.',
    );
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy.html');
  });

  it('offers the configured social providers first', () => {
    render(
      <MemoryRouter>
        <Welcome />
      </MemoryRouter>,
    );
    screen.getByTestId('social-Apple').click();
    expect(social.pick).toHaveBeenCalledWith('Apple');
    expect(screen.getByTestId('social-Google')).toHaveTextContent('Continue with Google');
  });
});
