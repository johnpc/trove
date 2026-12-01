import { createOutline } from 'ionicons/icons';
import { EmptyState } from '../shell/EmptyState';
import { ComposePane } from './ComposePane';

/** The wide screen's second column on Drafts: the draft being written, or the
 * invitation to pick one. The same two states the reading pane has, so the
 * divider means the same thing on every list. */
export function DraftsPane({ open }: { open: boolean }) {
  if (open) return <ComposePane />;
  return (
    <section className="inbox__pane" aria-label="Draft" data-testid="drafts-pane">
      <EmptyState
        icon={createOutline}
        title="Nothing open"
        message="Pick a draft to carry on writing it here."
        testId="drafts-pane-empty"
      />
    </section>
  );
}
