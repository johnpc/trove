import type { MessageStatus } from '../../state/message';
import { HoverArchive } from './HoverArchive';
import { RowAction } from './RowAction';
import { EndOptions, StartOptions } from './RowOptions';

/** Every way to act on a row from the row itself: the right-swipe's Keep /
 * Restore, the Keep / Restore glyph in the trailing lane, the pointer-only
 * archive, and the left-swipe's Archive. None of it is mounted while the list
 * is being edited — the bar below holds the verbs then, and a half-open row
 * under a tick would be two decisions at once. */
export function RowActions({
  subject,
  status,
  kept,
  archived,
  restoreLabel,
  read,
  onToggleKept,
  onRestore,
  onArchive,
  onToggleRead,
}: {
  subject: string;
  status: MessageStatus;
  kept: boolean;
  archived: boolean;
  restoreLabel: string;
  read: boolean;
  onToggleKept: () => void;
  onRestore: () => void;
  onArchive: () => void;
  onToggleRead: () => void;
}) {
  return (
    <>
      <StartOptions
        archived={archived}
        restoreLabel={restoreLabel}
        kept={kept}
        onRestore={onRestore}
        onToggleKept={onToggleKept}
      />
      {/* Beside the link, not inside it: Ionic slots the end slot into the
          item's own anchor, and a button nested in a link is ambiguous to
          assistive tech and to the keyboard. */}
      <RowAction
        subject={subject}
        status={status}
        kept={kept}
        onToggleKept={onToggleKept}
        onRestore={onRestore}
      />
      {!archived && <HoverArchive subject={subject} onArchive={onArchive} />}
      {!archived && <EndOptions onArchive={onArchive} read={read} onToggleRead={onToggleRead} />}
    </>
  );
}
