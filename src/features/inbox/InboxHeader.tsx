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
import { MailboxPicker } from './MailboxPicker';
import type { InboxMode } from './useInbox';

interface Props {
  mode: InboxMode;
  title: string;
  mailboxes: MailboxRecord[];
  filter: { selected: string | null; select: (id: string | null) => void };
  search: { value: string | null; set: (q: string | null) => void };
}

const SEARCH: Record<InboxMode, string> = {
  inbox: 'Search mail',
  archive: 'Search the archive',
  folder: 'Search this folder',
};

/** The list screen's header: the title (which is the mailbox picker on phones,
 * the way Apple Mail names the mailbox you are in), and the way into (or back
 * out of) the Archive. The chosen mailbox follows into the Archive view. */
export function InboxHeader({ mode, title, mailboxes, filter, search }: Props) {
  const archiveHref = filter.selected ? `/archive?mailbox=${filter.selected}` : '/archive';
  return (
    <IonHeader>
      <IonToolbar>
        {mode !== 'inbox' && (
          <IonButtons slot="start">
            <IonBackButton defaultHref="/inbox" text={mode === 'folder' ? 'Back' : 'Inbox'} />
          </IonButtons>
        )}
        <IonTitle data-testid="screen-title">
          {mode === 'folder' ? (
            title
          ) : (
            <MailboxPicker
              title={title}
              mailboxes={mailboxes}
              selected={filter.selected}
              onSelect={filter.select}
            />
          )}
        </IonTitle>
        <IonButtons slot="end">
          <IonButton routerLink="/compose" aria-label="New message" data-testid="open-compose">
            <IonIcon slot="icon-only" icon={createOutline} />
          </IonButton>
          {mode === 'inbox' && (
            <IonButton routerLink={archiveHref} aria-label="Archive" data-testid="open-archive">
              <IonIcon slot="icon-only" icon={archiveOutline} />
            </IonButton>
          )}
        </IonButtons>
      </IonToolbar>
      <IonSearchbar
        className="inbox__search"
        placeholder={SEARCH[mode]}
        value={search.value ?? ''}
        debounce={150}
        onIonInput={(e) => search.set(e.detail.value?.trim() || null)}
        data-testid="inbox-search"
      />
    </IonHeader>
  );
}
