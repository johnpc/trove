import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonPage,
  IonToolbar,
} from '@ionic/react';
import { archiveOutline, bookmark, bookmarkOutline } from 'ionicons/icons';
import { formatFull } from '../inbox/triage';
import { LoadState } from '../shell/LoadState';
import { TabBar } from '../shell/TabBar';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { useMessageDetail } from './useMessageDetail';
import './messageDetail.css';

/** A single email, with Keep and Archive as the only two decisions. */
export function MessageDetail() {
  const { message: m, status, refetch, keep, archive } = useMessageDetail();
  useDocumentTitle(m?.subject);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/inbox" text="Inbox" />
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <LoadState status={status} onRetry={() => void refetch()} emptyTitle="This email is gone">
          {m && (
            <article className="mail" data-testid="message-detail">
              <h1 className="mail__subject tv-heading" data-testid="message-subject">
                {m.subject}
              </h1>
              <p className="mail__meta">
                <span className="mail__from">{m.fromName}</span>
                <span className="tv-muted"> · {m.fromAddress}</span>
              </p>
              <time className="mail__time tv-muted" dateTime={m.receivedAt}>
                {formatFull(m.receivedAt)}
              </time>
              <pre className="mail__body" data-testid="message-body">
                {m.body}
              </pre>
            </article>
          )}
        </LoadState>
      </IonContent>
      {/* Wide screens keep the rail; phones keep the footer actions and the back button. */}
      <div className="mail__rail">
        <TabBar active="Mail" />
      </div>
      {m && (
        <IonFooter className="mail__footer">
          <IonToolbar>
            <div className="mail__actions">
              <IonButton
                fill={m.kept ? 'solid' : 'outline'}
                color="primary"
                onClick={keep}
                aria-pressed={!!m.kept}
                data-testid="detail-keep"
              >
                <IonIcon slot="start" icon={m.kept ? bookmark : bookmarkOutline} />
                {m.kept ? 'Kept' : 'Keep'}
              </IonButton>
              <IonButton
                fill="outline"
                color="medium"
                onClick={archive}
                data-testid="detail-archive"
              >
                <IonIcon slot="start" icon={archiveOutline} />
                Archive
              </IonButton>
            </div>
          </IonToolbar>
        </IonFooter>
      )}
    </IonPage>
  );
}
