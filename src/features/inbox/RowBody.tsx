import { IonItem } from '@ionic/react';
import { RowCheck, type RowSelect } from './RowCheck';
import { RowLabel } from './RowLabel';
import { initialOf, type InboxMessage } from './triage';

/** The tappable part of a row: the sender's initial and the row's text. A link,
 * so a tap opens the message and the keyboard reaches it; the row's buttons sit
 * beside it (Ionic slots the end slot into this anchor). */
export function RowBody({
  m,
  href,
  seen,
  kept,
  archived,
  known,
  addressee,
  place = null,
  onOpen,
  select,
}: {
  m: InboxMessage;
  href: string;
  seen: boolean;
  kept: boolean;
  archived: boolean;
  known: boolean;
  addressee: string | null;
  /** Where it lives when that is not this list (RowLabel). */
  place?: string | null;
  onOpen: (id: string) => void;
  /** Set while the list is being edited: a tap picks the row, and there is no
   * link to follow — a routerLink would navigate under the tick. */
  select?: RowSelect;
}) {
  return (
    <IonItem
      routerLink={select ? undefined : href}
      button={!!select}
      detail={false}
      lines="full"
      className="row__item"
      aria-checked={select ? (select.chosen ? 'true' : 'false') : undefined}
      role={select ? 'checkbox' : undefined}
      onClick={() => (select ? select.toggle(m.id) : onOpen(m.id))}
    >
      {select && <RowCheck chosen={select.chosen} />}
      <div className="row__avatar" aria-hidden="true">
        {initialOf(m.fromName)}
      </div>
      <RowLabel
        m={m}
        seen={seen}
        kept={kept}
        archived={archived}
        known={known}
        addressee={addressee}
        place={place}
      />
    </IonItem>
  );
}
