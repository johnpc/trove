import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SweepFab } from './SweepFab';
import { markSeen, resetSeen, useSeen } from './seenSession';

describe('SweepFab', () => {
  it('shows the count and label and fires on Enter', () => {
    const onSweep = vi.fn();
    render(<SweepFab count={3} onSweep={onSweep} />);
    expect(screen.getByTestId('sweep-count')).toHaveTextContent('3');
    expect(screen.getByTestId('sweep-label')).toHaveTextContent('Slide to archive 3 seen emails');
    fireEvent.keyDown(screen.getByTestId('sweep-handle'), { key: 'Enter' });
    expect(onSweep).toHaveBeenCalledOnce();
  });

  it('freezes the count while the handle is held and pauses seen-marking', () => {
    resetSeen();
    const { result } = renderHook(() => useSeen());
    const { rerender } = render(<SweepFab count={2} onSweep={vi.fn()} />);
    const handle = screen.getByTestId('sweep-handle');
    fireEvent.pointerDown(handle, { clientX: 0, pointerId: 1 });
    rerender(<SweepFab count={5} onSweep={vi.fn()} />);
    expect(screen.getByTestId('sweep-count')).toHaveTextContent('2');
    act(() => markSeen('m-1'));
    expect(result.current.has('m-1')).toBe(false);
    fireEvent.pointerUp(handle);
    expect(screen.getByTestId('sweep-count')).toHaveTextContent('5');
    // The mark made under the thumb was deferred, not lost: it lands on release.
    expect(result.current.has('m-1')).toBe(true);
    resetSeen();
  });

  it('idles with nothing to archive', () => {
    render(<SweepFab count={0} onSweep={vi.fn()} />);
    expect(screen.getByTestId('sweep-fab')).toHaveClass('sweep--idle');
    expect(screen.queryByTestId('sweep-count')).toBeNull();
    expect(screen.getByTestId('sweep-handle')).toHaveAttribute('aria-disabled', 'true');
  });
});
