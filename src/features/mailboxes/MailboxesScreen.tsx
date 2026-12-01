import {
  IonBadge,
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { createOutline, personCircleOutline } from 'ionicons/icons';
import { useSavedDrafts } from '../compose/useSavedDrafts';
import { LogoMark } from '../shell/LogoMark';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { useRememberScreen } from '../shell/useRememberScreen';
import { FolderCards } from './FolderCards';
import { useCollapsed } from './useCollapsed';
import { SharedRows } from './SharedRows';
import { useMailboxGroups } from './useMailboxGroups';
import { useOpenBeneath } from './useOpenBeneath';
import './mailboxesScreen.css';

/** The phone's first screen, shaped like Apple Mail's Mailboxes: All Inboxes,
 * each mailbox, the Archive, then every mailbox's folders. The sidebar does
 * this job from 768px, so this screen exists only below it. */
export function MailboxesScreen() {
  const { allCount, boxes, foldersOf } = useMailboxGroups();
  const drafts = useSavedDrafts().length;
  const fold = useCollapsed();
  useDocumentTitle('Mailboxes');
  useRememberScreen();
  useOpenBeneath();
  return (
    <IonPage className="mailboxes-page" data-testid="mailboxes-screen">
      <IonHeader>
        <IonToolbar>
          <IonTitle>Mailboxes</IonTitle>
          <IonButtons slot="end">
            <IonButton routerLink="/settings" aria-label="You" data-testid="tab-you">
              <IonIcon slot="icon-only" icon={personCircleOutline} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonList inset data-testid="mailboxes-list">
          <IonItem routerLink="/inbox" detail data-testid="tab-mail">
            <span className="mbx__slot" slot="start" aria-hidden="true">
              <LogoMark size={22} />
            </span>
            <IonLabel>All Inboxes</IonLabel>
            {!!allCount && <IonBadge slot="end">{allCount}</IonBadge>}
          </IonItem>
          {boxes.map((mb) => (
            <IonItem
              key={mb.testId}
              routerLink={mb.to}
              detail
              data-testid={mb.testId.replace('side-', 'mailboxes-')}
            >
              <span className="mbx__slot" slot="start" aria-hidden="true">
                <span className="mbx__dot" style={{ background: mb.color }} />
              </span>
              <IonLabel>{mb.label}</IonLabel>
              {!!mb.count && <IonBadge slot="end">{mb.count}</IonBadge>}
            </IonItem>
          ))}
          <SharedRows drafts={drafts} />
        </IonList>
        {boxes.map((mb) => {
          const id = mb.testId.replace('side-mailbox-', '');
          return (
            <FolderCards
              key={`f-${mb.testId}`}
              box={mb}
              folders={foldersOf(mb)}
              collapsed={fold.collapsed(id)}
              onToggle={() => fold.toggle(id)}
            />
          );
        })}
      </IonContent>
      <IonFooter className="phone-bar">
        <IonToolbar>
          <IonButtons slot="end">
            <IonButton routerLink="/compose" aria-label="New message" data-testid="open-compose">
              <IonIcon slot="icon-only" icon={createOutline} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonFooter>
    </IonPage>
  );
}
