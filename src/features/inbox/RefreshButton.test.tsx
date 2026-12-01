import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RefreshButton } from './RefreshButton';

describe('RefreshButton', () => {
  it('asks for mail, and spins instead while a read is in flight', () => {
    const onRefresh = vi.fn();
    const { rerender } = render(<RefreshButton fetching={false} onRefresh={onRefresh} />);
    const button = screen.getByTestId('list-refresh');
    expect(button).toHaveAttribute('aria-label', 'Check for mail');
    fireEvent.click(button);
    expect(onRefresh).toHaveBeenCalledTimes(1);
    rerender(<RefreshButton fetching onRefresh={onRefresh} />);
    expect(screen.getByTestId('list-refresh')).toHaveAttribute('aria-label', 'Checking for mail');
    expect(screen.getByTestId('list-refresh')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByTestId('list-refresh').querySelector('ion-spinner')).toBeTruthy();
  });
});
