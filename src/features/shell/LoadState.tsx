import { type ReactNode } from 'react';
import { alertCircleOutline, fileTrayOutline } from 'ionicons/icons';
import type { LoadStatus } from '../../state/load';
import { EmptyState } from './EmptyState';
import { SkeletonRows } from './SkeletonRows';

interface LoadStateProps {
  /** One word from the load machine: loading | error | empty | ready. */
  status: LoadStatus;
  emptyTitle?: string;
  emptyMessage?: string;
  /** A bespoke empty state (e.g. one with a CTA) — overrides emptyTitle/Message. */
  emptyState?: ReactNode;
  /** Something to offer under an empty state's words — a way on, not a retry. */
  emptyExtra?: ReactNode;
  /** Retry the failed fetch (react-query refetch). */
  onRetry?: () => void;
  skeleton?: ReactNode;
  children: ReactNode;
}

/** Uniform gate for a data screen. Skeletons while loading, a retryable error
 * on failure, an empty state when there's nothing, else the children. */
export function LoadState({
  status,
  emptyTitle = 'Nothing here yet',
  emptyMessage,
  emptyState,
  emptyExtra,
  onRetry,
  skeleton,
  children,
}: LoadStateProps) {
  switch (status) {
    case 'loading':
      return <div data-testid="load-loading">{skeleton ?? <SkeletonRows />}</div>;
    case 'error':
      return (
        <EmptyState
          icon={alertCircleOutline}
          title="Something went wrong"
          message="We couldn’t load this. Check your connection and try again."
          testId="load-error"
        >
          {onRetry && (
            <button
              type="button"
              className="empty-state__cta"
              data-testid="load-retry"
              onClick={onRetry}
            >
              Try again
            </button>
          )}
        </EmptyState>
      );
    case 'empty':
      if (emptyState) return <>{emptyState}</>;
      return (
        <EmptyState
          icon={fileTrayOutline}
          title={emptyTitle}
          message={emptyMessage}
          testId="load-empty"
        >
          {emptyExtra}
        </EmptyState>
      );
    case 'ready':
      return <>{children}</>;
  }
}
