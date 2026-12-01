import type { ReactNode } from 'react';

/** The list column and, on a wide screen, the reading pane beside it. One
 * element so the screen above it reads as a page, not a layout. */
export function InboxBody({
  layout,
  list,
  pane,
}: {
  layout: string;
  list: ReactNode;
  pane: ReactNode;
}) {
  return (
    <div className={layout}>
      {list}
      {pane}
    </div>
  );
}
