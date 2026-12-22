import { IonIcon, IonLabel } from '@ionic/react';
import { attachOutline } from 'ionicons/icons';
import { shownSnippet } from '../../../amplify/functions/mail/plainText';
import { attachmentsOf } from '../message/attachmentList';
import { formatReceived, type InboxMessage } from './triage';

interface Props {
  m: InboxMessage;
  seen: boolean;
  kept: boolean;
  /** Out of the inbox (archived or filed): the kept badge drops its explanation. */
  archived: boolean;
  known: boolean;
  /** Sent folder: who received it, in the sender's place. */
  addressee?: string | null;
  /** Where the row lives when that is not this list ("Archive", a folder). */
  place?: string | null;
}

/** What a screen reader hears about the row's fate: the same words the state
 * line shows sighted readers, since the tint and the missing preview say nothing aloud. */
function spokenState({ m, seen, kept, archived, known }: Props): string {
  const parts: string[] = [];
  if (!m.read) parts.push('Unread.');
  if (archived) return parts.join(' ');
  if (kept)
    parts.push(known ? 'Kept: you have emailed them.' : 'Kept: the sweep leaves this alone.');
  else if (seen) parts.push('Seen: the next sweep archives this unless you keep it.');
  return parts.join(' ');
}

/** The row's text: sender and time, subject, preview, kept badge. The same
 * lines in every state — a seen row dims, it does not shrink. */
export function RowLabel(props: Props) {
  const { m } = props;
  const spoken = spokenState(props);
  return (
    <IonLabel className="row__label">
      {spoken && <span className="tv-sr-only">{spoken}</span>}
      <div className="row__top">
        <span className="row__from" data-testid="row-from">
          {props.addressee ?? m.fromName}
        </span>
        {props.place && (
          <span className="row__place tv-muted" data-testid="row-place">
            {props.place}
          </span>
        )}
        <span className="row__when">
          {attachmentsOf(m).length > 0 && (
            <IonIcon
              icon={attachOutline}
              className="row__clip tv-muted"
              aria-label="Has attachments"
              data-testid="row-clip"
            />
          )}
          <time className="row__time tv-muted" dateTime={m.receivedAt}>
            {formatReceived(m.receivedAt)}
          </time>
        </span>
      </div>
      <h3 className="row__subject" data-testid="row-subject">
        {m.subject}
      </h3>
      <p className="row__snippet tv-muted">{shownSnippet(m.snippet, m.subject)}</p>
      {/* No caption: a row that grew a fourth line on Keep moved under the
          thumb, the one thing a row's state must never do. The purple edge bar
          and the filled bookmark say kept; the detail page explains why. */}
    </IonLabel>
  );
}
