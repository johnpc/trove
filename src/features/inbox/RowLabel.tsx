import { IonLabel } from '@ionic/react';
import { formatReceived, type InboxMessage } from './triage';

interface Props {
  m: InboxMessage;
  seen: boolean;
  kept: boolean;
  /** Out of the inbox (archived or filed): the kept badge drops its explanation. */
  archived: boolean;
  known: boolean;
}

/** What a screen reader hears about the row's fate: the same words the state
 * line shows sighted readers, since the tint and the missing preview say nothing aloud. */
function spokenState({ m, seen, kept, archived }: Props): string {
  const parts: string[] = [];
  if (!m.read) parts.push('Unread.');
  if (archived) return parts.join(' ');
  if (kept) parts.push('Kept: the sweep leaves this alone.');
  else if (seen) parts.push('Seen: the next sweep archives this unless you keep it.');
  return parts.join(' ');
}

/** The row's text: sender and time, subject, preview, kept badge. The same
 * lines in every state — a seen row dims, it does not shrink. */
export function RowLabel(props: Props) {
  const { m, kept, archived, known } = props;
  const spoken = spokenState(props);
  return (
    <IonLabel className="row__label">
      {spoken && <span className="tv-sr-only">{spoken}</span>}
      <div className="row__top">
        <span className="row__from" data-testid="row-from">
          {m.fromName}
        </span>
        <time className="row__time tv-muted" dateTime={m.receivedAt}>
          {formatReceived(m.receivedAt)}
        </time>
      </div>
      <h3 className="row__subject" data-testid="row-subject">
        {m.subject}
      </h3>
      <p className="row__snippet tv-muted">{m.snippet}</p>
      {/* Out of the inbox there is no sweep to be left alone by: the filled
          bookmark says what Restore would bring back; the words would contradict
          the only definition of Kept the reader has. */}
      {kept && !archived && (
        <span className="row__badge" data-testid="row-kept-badge">
          {known ? 'Kept · you’ve emailed them' : 'Kept'}
        </span>
      )}
    </IonLabel>
  );
}
