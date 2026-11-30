import { IonItem, IonLabel, IonList, IonNote } from '@ionic/react';
import type { MailboxRecord } from '../../lib/dataClient';
import { formatFull } from '../inbox/triage';
import { mailboxTag } from '../settings/mailboxTag';
import { useGmailConnect } from './useGmailConnect';

/** The mailbox's account rows: address with its provider tag, the last sync,
 * and the sync error when there is one. Same shape as the You list. */
export function MailboxFacts({ mb }: { mb: MailboxRecord }) {
  const gmail = useGmailConnect();
  return (
    <IonList inset>
      <IonItem>
        <IonLabel>
          <h3 data-testid="mailbox-address">{mb.address}</h3>
          <p className="tv-sub">{mb.displayName}</p>
        </IonLabel>
        <IonNote slot="end">{mailboxTag(mb)}</IonNote>
      </IonItem>
      {mb.lastSyncedAt && (
        <IonItem>
          <IonLabel>
            <h3>Last synced</h3>
            <p className="tv-sub">{formatFull(mb.lastSyncedAt)}</p>
          </IonLabel>
        </IonItem>
      )}
      {mb.provider === 'GMAIL' && (
        <IonItem
          button
          detail
          disabled={gmail.busy}
          onClick={() => void gmail.start()}
          data-testid="mailbox-reconnect"
        >
          <IonLabel>
            <h3>{gmail.busy ? 'Reconnecting…' : 'Reconnect Gmail'}</h3>
            <p className="tv-sub">
              {gmail.error ?? 'Sign in again to renew access, for example to send mail.'}
            </p>
          </IonLabel>
        </IonItem>
      )}
      {mb.provider === 'IMAP' && (
        <IonItem button detail routerLink="/connect/imap" data-testid="mailbox-reconnect">
          <IonLabel>
            <h3>Reconnect</h3>
            <p className="tv-sub">Enter a new app-specific password for this address.</p>
          </IonLabel>
        </IonItem>
      )}
      {mb.syncStatus === 'ERROR' && mb.syncError && (
        <IonItem>
          <IonLabel>
            <h3>Needs attention</h3>
            <p className="tv-sub" data-testid="mailbox-sync-error">
              {mb.syncError}
            </p>
          </IonLabel>
        </IonItem>
      )}
    </IonList>
  );
}
