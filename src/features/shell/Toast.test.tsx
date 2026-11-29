import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { Toast } from './Toast';
import { showToast } from './toastBus';

describe('Toast', () => {
  afterEach(() => vi.useRealTimers());

  it('renders nothing until a message arrives, then auto-dismisses', () => {
    vi.useFakeTimers();
    render(<Toast />);
    expect(screen.queryByTestId('app-toast')).toBeNull();
    act(() => showToast('Saved', undefined, 1000));
    expect(screen.getByRole('alert')).toHaveTextContent('Saved');
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.queryByTestId('app-toast')).toBeNull();
  });

  it('runs the action and dismisses; the close button dismisses too', () => {
    render(<Toast />);
    const run = vi.fn();
    act(() => showToast('Archived 3 emails', { label: 'Undo', run }));
    fireEvent.click(screen.getByTestId('app-toast-action'));
    expect(run).toHaveBeenCalledOnce();
    expect(screen.queryByTestId('app-toast')).toBeNull();

    act(() => showToast('Note'));
    fireEvent.click(screen.getByLabelText('Dismiss'));
    expect(screen.queryByTestId('app-toast')).toBeNull();
  });
});
