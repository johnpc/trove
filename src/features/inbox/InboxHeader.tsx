import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonHeader,
  IonIcon,
  IonSearchbar,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { archiveOutline, createOutline } from 'ionicons/icons';
import type { MailboxRecord } from '../../lib/dataClient';
import { MailboxChips } from './MailboxChips';
import type { InboxMode } from './useInbox';

interface Props {
  mode: InboxMode;
  title: string;
  mailboxes: MailboxRecord[];
  filter: { selected: string | null; select: (id: string | null) => void };
  search: { value: string | null; set: (q: string | null) => void };
}

/** The list screen's header: title, the way into (or back out of) the Archive,
 * and the mailbox chips. The chosen mailbox follows into the Archive view. */
export function InboxHeader({ mode, title, mailboxes, filter, search }: Props) {
  const archiveHref = filter.selected ? `/archive?mailbox=${filter.selected}` : '/archive';
  return (
    <IonHeader>
      <IonToolbar>
        {mode === 'archive' && (
          <IonButtons slot="start">
            <IonBackButton defaultHref="/inbox" text="Inbox" />
          </IonButtons>
        )}
        <IonTitle data-testid="screen-title">{title}</IonTitle>
        {mode === 'inbox' && (
          <IonButtons slot="end">
            <IonButton routerLink="/compose" aria-label="New message" data-testid="open-compose">
              <IonIcon slot="icon-only" icon={createOutline} />
            </IonButton>
            <IonButton routerLink={archiveHref} aria-label="Archive" data-testid="open-archive">
              <IonIcon slot="icon-only" icon={archiveOutline} />
            </IonButton>
          </IonButtons>
        )}
      </IonToolbar>
      <IonSearchbar
        className="inbox__search"
        placeholder={mode === 'archive' ? 'Search the archive' : 'Search mail'}
        value={search.value ?? ''}
        debounce={150}
        onIonInput={(e) => search.set(e.detail.value?.trim() || null)}
        data-testid="inbox-search"
      />
      <MailboxChips mailboxes={mailboxes} selected={filter.selected} onSelect={filter.select} />
    </IonHeader>
  );
}
