import { messageStatus, type MessageStatus } from '../../state/message';
import { useSeen } from '../inbox/seenSession';
import type { InboxMessage } from '../inbox/triage';

/** What the sweep will do with this message, in the person's own words. The
 * same sentence on the phone page and in the reading pane. */
const STATE_LINE: Record<MessageStatus, string> = {
  fresh: '',
  seen: 'Seen · the next sweep archives this unless you keep it.',
  kept: 'Kept · the sweep leaves this alone.',
  filed: 'Filed in a folder · the sweep never sees it.',
  archived: 'In the Archive.',
};

export function StateLine({ m, status }: { m: InboxMessage; status?: MessageStatus | null }) {
  const seen = useSeen();
  const line = STATE_LINE[status ?? messageStatus(m, seen.has(m.id))];
  if (!line) return null;
  return (
    <p className="mail__state tv-muted" data-testid="pane-state">
      {line}
    </p>
  );
}
