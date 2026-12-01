import { IonItem } from '@ionic/react';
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
  onOpen,
}: {
  m: InboxMessage;
  href: string;
  seen: boolean;
  kept: boolean;
  archived: boolean;
  known: boolean;
  addressee: string | null;
  onOpen: (id: string) => void;
}) {
  return (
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
      <RowLabel
        m={m}
        seen={seen}
        kept={kept}
        archived={archived}
        known={known}
        addressee={addressee}
      />
    </IonItem>
  );
}
