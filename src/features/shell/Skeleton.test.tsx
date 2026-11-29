import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { Skeleton } from './Skeleton';
import { SkeletonRows } from './SkeletonRows';

describe('Skeleton', () => {
  it('applies the requested geometry and defaults', () => {
    const { rerender } = render(<Skeleton width="40%" height="2rem" radius="50%" />);
    expect(screen.getByTestId('skeleton').style.width).toBe('40%');
    expect(screen.getByTestId('skeleton').style.height).toBe('2rem');
    rerender(<Skeleton />);
    expect(screen.getByTestId('skeleton').style.width).toBe('100%');
  });

  it('SkeletonRows renders the requested count with an accessible label', () => {
    render(<SkeletonRows count={3} label="Loading mail" />);
    expect(screen.getByLabelText('Loading mail').children).toHaveLength(3);
    expect(screen.getByTestId('skeleton-rows')).toHaveAttribute('aria-busy', 'true');
  });
});
