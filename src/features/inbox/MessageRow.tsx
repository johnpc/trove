import { IonItem, IonItemSliding, IonLabel } from '@ionic/react';
import type { MessageStatus } from '../../state/message';
import { HoverArchive } from './HoverArchive';
import { KeepButton } from './KeepButton';
import { RestoreButton } from './RestoreButton';
import { EndOptions, StartOptions } from './RowOptions';
import { formatReceived, initialOf, type InboxMessage } from './triage';
import './messageRow.css';

interface Props {
  message: InboxMessage;
  /** fresh | seen (this session) | kept — the inbox hook folds the seen set in. */
  status: MessageStatus;
  /** Sender is someone the user has written to (explains the default keep). */
  known: boolean;
  /** Where a tap goes: its own page on phones, `?m=<id>` beside the list when wide. */
  href: string;
  /** Open in the reading pane right now (wide screens). */
  selected?: boolean;
  observe: (el: HTMLElement | null) => void;
  onToggleKept: (id: string) => void;
  onArchive: (id: string) => void;
  /** Archive view only: bring the row back to the inbox. */
  onRestore?: (id: string) => void;
}

/** One inbox row. Swipe right → Keep, swipe left → Archive, tap → open. The row
 * wears its status as a class: fresh (full), seen (condensed and gray — the
 * sweep will take it — with a Keep pill), kept (full, purple badge); plus
 * `row--unread` when the provider still has it unread (cyan bar). */
export function MessageRow({
  message: m,
  status,
  known,
  href,
  selected = false,
  observe,
  onToggleKept,
  onArchive,
  onRestore,
}: Props) {
  const seen = status === 'seen';
  const archived = status === 'archived';
  // An archived row keeps its own flag, so Restore's outcome is legible.
  const kept = status === 'kept' || (archived && m.kept === true);

  return (
    <IonItemSliding
      className={`row row--${status}${m.read ? '' : ' row--unread'}${selected ? ' row--selected' : ''}`}
      data-testid="message-row"
      data-message-id={m.id}
      data-status={status}
      ref={observe}
    >
      <StartOptions
        archived={archived}
        kept={kept}
        onRestore={() => onRestore?.(m.id)}
        onToggleKept={() => onToggleKept(m.id)}
      />
      <IonItem routerLink={href} detail={false} lines="full" className="row__item">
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
          {!seen && <p className="row__snippet tv-muted">{m.snippet}</p>}
          {kept && (
            <span className="row__badge" data-testid="row-kept-badge">
              {known && !archived ? 'Kept · you’ve emailed them' : 'Kept'}
            </span>
          )}
        </IonLabel>
        {archived ? (
          <RestoreButton subject={m.subject} onRestore={() => onRestore?.(m.id)} />
        ) : (
          <KeepButton
            kept={kept}
            prominent={seen}
            subject={m.subject}
            onToggle={() => onToggleKept(m.id)}
          />
        )}
      </IonItem>
      {!archived && <HoverArchive subject={m.subject} onArchive={() => onArchive(m.id)} />}
      {!archived && <EndOptions onArchive={() => onArchive(m.id)} />}
    </IonItemSliding>
  );
}
