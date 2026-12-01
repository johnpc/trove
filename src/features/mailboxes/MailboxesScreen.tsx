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
  IonListHeader,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { archiveOutline, createOutline, folderOutline, personCircleOutline } from 'ionicons/icons';
import { LogoMark } from '../shell/LogoMark';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { useMailboxGroups } from './useMailboxGroups';
import './mailboxesScreen.css';

/** The phone's first screen, shaped like Apple Mail's Mailboxes: All Inboxes,
 * each mailbox, the Archive, then every mailbox's folders. The sidebar does
 * this job from 768px, so this screen exists only below it. */
export function MailboxesScreen() {
  const { allCount, boxes, foldersOf } = useMailboxGroups();
  useDocumentTitle('Mailboxes');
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
            <span className="mbx__mark" slot="start" aria-hidden="true">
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
              <span className="mbx__dot" slot="start" style={{ background: mb.color }} />
              <IonLabel>{mb.label}</IonLabel>
              {!!mb.count && <IonBadge slot="end">{mb.count}</IonBadge>}
            </IonItem>
          ))}
          <IonItem routerLink="/archive" detail data-testid="mailboxes-archive">
            <IonIcon slot="start" icon={archiveOutline} aria-hidden="true" />
            <IonLabel>Archive</IonLabel>
          </IonItem>
        </IonList>
        {boxes.map((mb) => {
          const fs = foldersOf(mb);
          return fs.length ? (
            <IonList inset key={`f-${mb.testId}`}>
              <IonListHeader>{mb.label}</IonListHeader>
              {fs.map((f) => (
                <IonItem
                  key={f.testId}
                  routerLink={f.to}
                  detail
                  data-testid={f.testId.replace('side-', 'mailboxes-')}
                >
                  <IonIcon slot="start" icon={folderOutline} aria-hidden="true" />
                  <IonLabel>{f.label}</IonLabel>
                </IonItem>
              ))}
            </IonList>
          ) : null;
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
