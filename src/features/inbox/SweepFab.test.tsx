import { fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SweepFab } from './SweepFab';

describe('SweepFab', () => {
  it('shows the count and label and fires on Enter', () => {
    const onSweep = vi.fn();
    render(<SweepFab count={3} onSweep={onSweep} />);
    expect(screen.getByTestId('sweep-count')).toHaveTextContent('3');
    expect(screen.getByTestId('sweep-label')).toHaveTextContent('Swipe to archive 3 seen emails');
    fireEvent.keyDown(screen.getByTestId('sweep-handle'), { key: 'Enter' });
    expect(onSweep).toHaveBeenCalledOnce();
  });

  it('idles with nothing to archive', () => {
    render(<SweepFab count={0} onSweep={vi.fn()} />);
    expect(screen.getByTestId('sweep-fab')).toHaveClass('sweep--idle');
    expect(screen.queryByTestId('sweep-count')).toBeNull();
    expect(screen.getByTestId('sweep-handle')).toHaveAttribute('aria-disabled', 'true');
  });
});
