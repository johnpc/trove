import {
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { Sidebar } from '../shell/Sidebar';
import { PhoneBack } from '../shell/PhoneBack';
import { ThemePicker } from '../theme/ThemePicker';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { NotificationSettings } from '../notify/NotificationSettings';
import { DeleteAccount } from './DeleteAccount';
import { MailboxList } from './MailboxList';
import { useSettings } from './useSettings';
import './settings.css';

/** Appearance, connected mailboxes, and the account. */
export function Settings() {
  const { email, mailboxes, signOut } = useSettings();
  useDocumentTitle('Settings');

  return (
    <IonPage>
      <Sidebar />
      <IonHeader>
        <IonToolbar>
          <PhoneBack href="/mailboxes" text="Mailboxes" />
          <IonTitle>You</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <div className="settings">
          <IonListHeader>Appearance</IonListHeader>
          <div className="settings__block">
            <ThemePicker />
          </div>

          <NotificationSettings />

          <IonListHeader>Mailboxes</IonListHeader>
          <MailboxList
            mailboxes={mailboxes.data}
            isLoading={mailboxes.isLoading}
            isError={mailboxes.isError}
            onRetry={() => void mailboxes.refetch()}
          />

          <IonListHeader>Account</IonListHeader>
          <IonList inset>
            <IonItem>
              <IonLabel>
                <p className="tv-sub">Signed in as</p>
                <h3 data-testid="settings-email">{email}</h3>
              </IonLabel>
            </IonItem>
            <IonItem
              button
              detail={false}
              onClick={() => void signOut()}
              data-testid="settings-signout"
            >
              <IonLabel color="danger">Sign out</IonLabel>
            </IonItem>
            <DeleteAccount email={email ?? ''} />
          </IonList>
          <p className="tv-muted settings__version">Trove v0.0.1</p>
        </div>
      </IonContent>
    </IonPage>
  );
}
