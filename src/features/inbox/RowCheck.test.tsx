import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RowCheck } from './RowCheck';

describe('RowCheck', () => {
  it('is an empty circle until the row is chosen, then a filled tick', () => {
    const { rerender } = render(<RowCheck chosen={false} />);
    expect(screen.getByTestId('row-check')).toHaveClass('row__check');
    expect(screen.getByTestId('row-check')).not.toHaveClass('row__check--on');
    rerender(<RowCheck chosen />);
    expect(screen.getByTestId('row-check-on')).toHaveClass('row__check--on');
  });
});
