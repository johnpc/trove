import { IonItemSliding } from '@ionic/react';
import type { MessageStatus } from '../../state/message';
import { HoverArchive } from './HoverArchive';
import { RowAction } from './RowAction';
import { RowBody } from './RowBody';
import { rowFlags } from './rowStatus';
import { EndOptions, StartOptions } from './RowOptions';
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
  addressee = null,
  href,
  selected = false,
  observe,
  onOpen,
  onToggleKept,
  onArchive,
  onRestore,
}: Props) {
  const { seen, archived, kept, restoreLabel } = rowFlags(status, m.kept);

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
        restoreLabel={restoreLabel}
        kept={kept}
        onRestore={() => onRestore?.(m.id)}
        onToggleKept={() => onToggleKept(m.id)}
      />
      <RowBody
        m={m}
        href={href}
        seen={seen}
        kept={kept}
        archived={archived}
        known={known}
        addressee={addressee}
        onOpen={onOpen}
      />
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
