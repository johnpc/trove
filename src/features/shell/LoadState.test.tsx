import { fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { LoadState } from './LoadState';

const child = <div data-testid="content">ready</div>;

describe('LoadState', () => {
  it('shows skeleton rows while loading (never the children)', () => {
    render(<LoadState status="loading">{child}</LoadState>);
    expect(screen.getByTestId('load-loading')).toBeInTheDocument();
    expect(screen.getByTestId('skeleton-rows')).toBeInTheDocument();
    expect(screen.queryByTestId('content')).toBeNull();
  });

  it('renders a bespoke skeleton override', () => {
    render(
      <LoadState status="loading" skeleton={<div data-testid="custom-skeleton" />}>
        {child}
      </LoadState>,
    );
    expect(screen.getByTestId('custom-skeleton')).toBeInTheDocument();
  });

  it('shows a retryable error', () => {
    const onRetry = vi.fn();
    render(
      <LoadState status="error" onRetry={onRetry}>
        {child}
      </LoadState>,
    );
    expect(screen.getByTestId('load-error')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('load-retry'));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('shows an error without a retry button when no handler is given', () => {
    render(<LoadState status="error">{child}</LoadState>);
    expect(screen.queryByTestId('load-retry')).toBeNull();
  });

  it('shows the empty state with custom copy, or a bespoke override', () => {
    const { rerender } = render(
      <LoadState status="empty" emptyTitle="Inbox clear" emptyMessage="Nice.">
        {child}
      </LoadState>,
    );
    expect(screen.getByTestId('load-empty')).toHaveTextContent('Inbox clear');
    expect(screen.getByTestId('load-empty')).toHaveTextContent('Nice.');
    rerender(
      <LoadState status="empty" emptyState={<p data-testid="custom-empty">hi</p>}>
        {child}
      </LoadState>,
    );
    expect(screen.getByTestId('custom-empty')).toBeInTheDocument();
  });

  it('renders the children when ready', () => {
    render(<LoadState status="ready">{child}</LoadState>);
    expect(screen.getByTestId('content')).toBeInTheDocument();
  });
});
