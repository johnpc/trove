import { IonItem, IonItemSliding } from '@ionic/react';
import type { MessageStatus } from '../../state/message';
import { HoverArchive } from './HoverArchive';
import { KeepButton } from './KeepButton';
import { RestoreButton } from './RestoreButton';
import { RowLabel } from './RowLabel';
import { EndOptions, StartOptions } from './RowOptions';
import { initialOf, type InboxMessage } from './triage';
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
  // Archived and filed rows are out of the inbox: one action brings them back.
  const archived = status === 'archived' || status === 'filed';
  // Such a row keeps its own flag, so the outcome of bringing it back is legible.
  const kept = status === 'kept' || (archived && m.kept === true);

  return (
    <IonItemSliding
      className={`row row--${status}${m.read ? '' : ' row--unread'}${selected ? ' row--selected' : ''}`}
      data-testid="message-row"
      data-message-id={m.id}
      aria-current={selected ? 'true' : undefined}
      data-status={status}
      ref={observe}
    >
      <StartOptions
        archived={archived}
        restoreLabel={status === 'filed' ? 'To inbox' : 'Restore'}
        kept={kept}
        onRestore={() => onRestore?.(m.id)}
        onToggleKept={() => onToggleKept(m.id)}
      />
      <IonItem routerLink={href} detail={false} lines="full" className="row__item">
        <div className="row__avatar" aria-hidden="true">
          {initialOf(m.fromName)}
        </div>
        <RowLabel m={m} seen={seen} kept={kept} archived={archived} known={known} />
      </IonItem>
      {/* Beside the link, not inside it: Ionic slots the end slot into the
          item's own anchor, and a button nested in a link is ambiguous to
          assistive tech and to the keyboard. */}
      {archived ? (
        <RestoreButton
          subject={m.subject}
          label={status === 'filed' ? 'To inbox' : 'Restore'}
          onRestore={() => onRestore?.(m.id)}
        />
      ) : (
        <KeepButton
          kept={kept}
          prominent={seen}
          subject={m.subject}
          onToggle={() => onToggleKept(m.id)}
        />
      )}
      {!archived && <HoverArchive subject={m.subject} onArchive={() => onArchive(m.id)} />}
      {!archived && <EndOptions onArchive={() => onArchive(m.id)} />}
    </IonItemSliding>
  );
}
