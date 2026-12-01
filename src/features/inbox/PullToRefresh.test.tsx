import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PullToRefresh } from './PullToRefresh';
import { settleRefresh } from './settleRefresh';

describe('PullToRefresh', () => {
  it('lets the spinner go after the read, whether it succeeded or failed', async () => {
    const complete = vi.fn();
    await settleRefresh(() => Promise.resolve(), complete);
    await settleRefresh(() => Promise.reject(new Error('offline')), complete);
    expect(complete).toHaveBeenCalledTimes(2);
  });

  it('renders Ionic refresher', () => {
    render(<PullToRefresh onRefresh={() => Promise.resolve()} />);
    expect(screen.getByTestId('pull-to-refresh')).toBeInTheDocument();
  });
});
