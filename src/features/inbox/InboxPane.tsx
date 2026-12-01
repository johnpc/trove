import { ComposePane } from '../compose/ComposePane';
import type { useComposing } from '../compose/useComposing';
import { ReadingPane } from './ReadingPane';
import type { usePane } from './usePane';

type Pane = ReturnType<typeof usePane>;

/** The wide screen's second column: a draft while one is open, else the
 * message the list has selected (or the pane's empty / loading state). */
export function InboxPane({
  composing,
  pane,
  restore,
}: {
  composing: ReturnType<typeof useComposing>;
  pane: Pick<Pane, 'open' | 'advance' | 'status'>;
  restore: (id: string) => void;
}) {
  if (composing.open) return <ComposePane />;
  return (
    <ReadingPane
      id={pane.open.selected}
      status={pane.status}
      onArchived={pane.advance}
      onRestore={(id) => {
        pane.advance();
        restore(id);
      }}
    />
  );
}
