import type { CSSProperties } from 'react';
import './skeleton.css';

interface SkeletonProps {
  width?: string;
  height?: string;
  radius?: string;
}

/** A single shimmering placeholder block — the atom every skeleton is built from.
 * Purely decorative (aria-hidden); consumes --tv-skeleton-* tokens only. */
export function Skeleton({ width, height, radius }: SkeletonProps) {
  const style: CSSProperties = {
    width: width ?? '100%',
    height: height ?? '1em',
    borderRadius: radius ?? 'var(--tv-radius-sm)',
  };
  return <span className="tv-skeleton" style={style} aria-hidden="true" data-testid="skeleton" />;
}
