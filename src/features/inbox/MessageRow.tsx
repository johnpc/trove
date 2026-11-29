import { IonItem, IonItemOption, IonItemOptions, IonItemSliding, IonLabel } from '@ionic/react';
import { messageStatus } from '../../state/message';
import { KeepButton } from './KeepButton';
import { formatReceived, initialOf, type InboxMessage } from './triage';
import './messageRow.css';

interface Props {
  message: InboxMessage;
  /** Sender is someone the user has written to (explains the default keep). */
  known: boolean;
  /** Show the "Kept" caption (true in the inbox; redundant on the Trove tab). */
  showKept?: boolean;
  observe: (el: HTMLElement | null) => void;
  onToggleKept: (id: string) => void;
  onArchive: (id: string) => void;
}

/** One inbox row. Swipe right → Keep, swipe left → Archive, tap → open. The row
 * wears its message status as a class: fresh (cyan bar), read (dimmed — the
 * sweep will take it), kept (purple badge). */
export function MessageRow({
  message: m,
  known,
  showKept = true,
  observe,
  onToggleKept,
  onArchive,
}: Props) {
  const status = messageStatus(m);
  const kept = status === 'kept';

  return (
    <IonItemSliding
      className={`row row--${status}`}
      data-testid="message-row"
      data-message-id={m.id}
      data-status={status}
      ref={observe}
    >
      <IonItemOptions side="start">
        <IonItemOption
          color="tertiary"
          onClick={() => onToggleKept(m.id)}
          data-testid="row-keep-option"
        >
          {kept ? 'Unkeep' : 'Keep'}
        </IonItemOption>
      </IonItemOptions>
      <IonItem routerLink={`/mail/${m.id}`} detail={false} lines="full" className="row__item">
        <div className="row__avatar" aria-hidden="true">
          {initialOf(m.fromName)}
        </div>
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
          <p className="row__snippet tv-muted">{m.snippet}</p>
          {kept && showKept && (
            <span className="row__badge" data-testid="row-kept-badge">
              {known ? 'Kept · you’ve emailed them' : 'Kept'}
            </span>
          )}
        </IonLabel>
        <KeepButton kept={kept} subject={m.subject} onToggle={() => onToggleKept(m.id)} />
      </IonItem>
      <IonItemOptions side="end">
        <IonItemOption
          color="success"
          onClick={() => onArchive(m.id)}
          data-testid="row-archive-option"
        >
          Archive
        </IonItemOption>
      </IonItemOptions>
    </IonItemSliding>
  );
}
