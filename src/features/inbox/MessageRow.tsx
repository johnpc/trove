import { IonItem, IonItemSliding } from '@ionic/react';
import type { MessageStatus } from '../../state/message';
import { HoverArchive } from './HoverArchive';
import { RowAction } from './RowAction';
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
  /** Tapped: the row is being opened (seen and read are decided there). */
  onOpen: (id: string) => void;
  onToggleKept: (id: string) => void;
  onArchive: (id: string) => void;
  /** Archive view only: bring the row back to the inbox. */
  onRestore?: (id: string) => void;
}

/** One inbox row. Swipe right → Keep, swipe left → Archive, tap → open. The row
 * wears its status as a class: fresh, seen (dimmed, grey edge bar — the sweep
 * will take it), kept (purple edge bar, filled bookmark); plus `row--unread`
 * when the provider still has it unread (cyan dot). Every state is the same
 * height: a row changing state must never move under the reader's thumb. */
export function MessageRow({
  message: m,
  status,
  known,
  href,
  selected = false,
  observe,
  onOpen,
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
      <IonItem
        routerLink={href}
        detail={false}
        lines="full"
        className="row__item"
        onClick={() => onOpen(m.id)}
      >
        <div className="row__avatar" aria-hidden="true">
          {initialOf(m.fromName)}
        </div>
        <RowLabel m={m} seen={seen} kept={kept} archived={archived} known={known} />
      </IonItem>
      {/* Beside the link, not inside it: Ionic slots the end slot into the
          item's own anchor, and a button nested in a link is ambiguous to
          assistive tech and to the keyboard. */}
      <RowAction
        subject={m.subject}
        status={status}
        kept={kept}
        onToggleKept={() => onToggleKept(m.id)}
        onRestore={() => onRestore?.(m.id)}
      />
      {!archived && <HoverArchive subject={m.subject} onArchive={() => onArchive(m.id)} />}
      {!archived && <EndOptions onArchive={() => onArchive(m.id)} />}
    </IonItemSliding>
  );
}
