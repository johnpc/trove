import { fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SocialButtons } from './SocialButtons';

describe('SocialButtons', () => {
  it('renders nothing when the backend has no providers', () => {
    const { container } = render(
      <SocialButtons providers={[]} busy={false} error={null} onPick={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('offers one button per provider, disables while busy, shows the error and divider', () => {
    const onPick = vi.fn();
    render(
      <SocialButtons
        providers={['Apple', 'Google']}
        busy={false}
        error="Sign-in failed."
        onPick={onPick}
        divider
      />,
    );
    fireEvent.click(screen.getByTestId('social-Google'));
    expect(onPick).toHaveBeenCalledWith('Google');
    expect(screen.getByTestId('social-Apple')).toHaveTextContent('Continue with Apple');
    expect(screen.getByRole('alert')).toHaveTextContent('Sign-in failed.');
    expect(screen.getByText('or with email')).toBeInTheDocument();
  });

  it('disables the buttons while a redirect is starting', () => {
    render(<SocialButtons providers={['Apple']} busy error={null} onPick={vi.fn()} />);
    expect(screen.getByTestId('social-Apple')).toBeDisabled();
  });
});
