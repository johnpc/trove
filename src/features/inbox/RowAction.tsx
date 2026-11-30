import { KeepButton } from './KeepButton';
import { RestoreButton } from './RestoreButton';
import type { MessageStatus } from '../../state/message';

/** The one trailing action a row offers, in its own reserved lane beside the
 * row's link: Keep on an inbox row, the way back on a row that has left it. */
export function RowAction({
  subject,
  status,
  kept,
  seen,
  onToggleKept,
  onRestore,
}: {
  subject: string;
  status: MessageStatus;
  kept: boolean;
  /** Seen rows wear the pill prominently: Keep is the decision left on them. */
  seen: boolean;
  onToggleKept: () => void;
  onRestore: () => void;
}) {
  if (status === 'archived' || status === 'filed') {
    return (
      <RestoreButton
        subject={subject}
        label={status === 'filed' ? 'To inbox' : 'Restore'}
        onRestore={onRestore}
      />
    );
  }
  return <KeepButton kept={kept} prominent={seen} subject={subject} onToggle={onToggleKept} />;
}
