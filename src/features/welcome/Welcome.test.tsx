import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import { Welcome } from './Welcome';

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
  });
});
