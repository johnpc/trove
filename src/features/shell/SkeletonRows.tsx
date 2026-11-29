import { Skeleton } from './Skeleton';

interface SkeletonRowsProps {
  count?: number;
  label?: string;
}

/** A list of message-shaped skeleton rows — the default placeholder for a data
 * screen while it loads: a sender line and a shorter subject line. */
export function SkeletonRows({ count = 6, label = 'Loading' }: SkeletonRowsProps) {
  return (
    <ul
      className="tv-skeleton-rows"
      aria-busy="true"
      aria-label={label}
      data-testid="skeleton-rows"
    >
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="tv-skeleton-row">
          <Skeleton width="48%" height="1rem" />
          <Skeleton width="78%" height="0.85rem" />
        </li>
      ))}
    </ul>
  );
}
