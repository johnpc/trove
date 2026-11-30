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

/** The row's text: sender and time, subject, preview (unless seen), kept badge. */
export function RowLabel({ m, seen, kept, archived, known }: Props) {
  return (
    <IonLabel className="row__label">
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
      {!seen && <p className="row__snippet tv-muted">{m.snippet}</p>}
      {kept && (
        <span className="row__badge" data-testid="row-kept-badge">
          {known && !archived ? 'Kept · you’ve emailed them' : 'Kept'}
        </span>
      )}
    </IonLabel>
  );
}
