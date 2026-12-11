import { IonItemSliding } from '@ionic/react';
import type { MessageStatus } from '../../state/message';
import { RowBody } from './RowBody';
import type { RowSelect } from './RowCheck';
import { RowActions } from './RowActions';
import { rowClassName, rowFlags } from './rowStatus';
import { useClosingRow } from './useClosingRow';
import type { InboxMessage } from './triage';
import './messageRow.css';

interface Props {
  message: InboxMessage;
  /** fresh | seen (this session) | kept — the inbox hook folds the seen set in. */
  status: MessageStatus;
  /** Sender is someone the user has written to (explains the default keep). */
  known: boolean;
  /** A Sent-folder row: "To Mom" takes the sender's place. */
  addressee?: string | null;
  /** Where a tap goes: its own page on phones, `?m=<id>` beside the list when wide. */
  href: string;
  /** Open in the reading pane right now (wide screens). */
  selected?: boolean;
  observe: (el: HTMLElement | null) => void;
  /** Tapped: the row is being opened (seen and read are decided there). */
  onOpen: (id: string) => void;
  onToggleKept: (id: string) => void;
  onArchive: (id: string) => void;
  /** Mark read / unread from the row's own swipe. */
  onToggleRead: (id: string) => void;
  /** Archive view only: bring the row back to the inbox. */
  onRestore?: (id: string) => void;
  /** Set while the list is being edited (see RowBody). */
  select?: RowSelect;
}

/** One inbox row. Swipe right → Keep, left → Archive (a full swipe acts with no
 * tap; either way the row closes on its new state: useClosingRow), tap → open.
 * It wears its status as a class: fresh, seen (dimmed, grey edge bar — the sweep
 * will take it), kept (purple edge bar, filled bookmark); plus `row--unread`
 * when the provider still has it unread (cyan dot). Every state is the same
 * height: a row changing state must never move under the reader's thumb. */
export function MessageRow({
  message: m,
  status,
  known,
  addressee = null,
  href,
  selected = false,
  observe,
  onOpen,
  onToggleKept,
  onArchive,
  onToggleRead,
  onRestore,
  select,
}: Props) {
  const { seen, archived, kept, restoreLabel } = rowFlags(status, m.kept);
  const { ref, closing } = useClosingRow(observe);

  return (
    <IonItemSliding
      // Editing suspends the swipes: the bar below is where the verbs are, and
      // a half-open row under a tick is two decisions at once.
      disabled={!!select}
      className={rowClassName(status, { read: m.read, selected, selecting: !!select })}
      data-testid="message-row"
      data-message-id={m.id}
      aria-current={selected ? 'true' : undefined}
      data-status={status}
      ref={ref}
    >
      <RowBody
        m={m}
        href={href}
        seen={seen}
        kept={kept}
        archived={archived}
        known={known}
        addressee={addressee}
        onOpen={onOpen}
        select={select}
      />
      {!select && (
        <RowActions
          subject={m.subject}
          status={status}
          kept={kept}
          archived={archived}
          restoreLabel={restoreLabel}
          read={!!m.read}
          onToggleKept={closing(() => onToggleKept(m.id))}
          onRestore={closing(() => onRestore?.(m.id))}
          onArchive={closing(() => onArchive(m.id))}
          onToggleRead={closing(() => onToggleRead(m.id))}
        />
      )}
    </IonItemSliding>
  );
}
