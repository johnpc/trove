import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { trashOutline } from 'ionicons/icons';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../shell/EmptyState';
import { PhoneBack } from '../shell/PhoneBack';
import { Sidebar } from '../shell/Sidebar';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { formatReceived } from '../inbox/triage';
import { draftRow } from './draftRow';
import { dropDraft } from './draftStore';
import { useSavedDrafts } from './useSavedDrafts';
import { documentTextOutline } from 'ionicons/icons';

/** Mail's Drafts: every message put down for later, newest first. A tap
 * reopens it as it was; the bin deletes it. */
export function DraftsPage() {
  const drafts = useSavedDrafts();
  const navigate = useNavigate();
  useDocumentTitle('Drafts');
  return (
    <IonPage className="drafts-page">
      <Sidebar />
      <IonHeader>
        <IonToolbar>
          <PhoneBack href="/mailboxes" text="Mailboxes" />
          <IonTitle data-testid="screen-title">Drafts</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        {drafts.length === 0 ? (
          <EmptyState
            icon={documentTextOutline}
            title="No drafts"
            message="A message you put down with Save Draft waits here."
            testId="drafts-empty"
          />
        ) : (
          <IonList inset data-testid="drafts-list">
            {drafts.map((d) => {
              const row = draftRow(d);
              return (
                <IonItem
                  key={d.key}
                  button
                  detail={false}
                  onClick={() => navigate(`/compose?${d.search}`)}
                  data-testid="draft-row"
                >
                  <IonLabel>
                    <p className="tv-sub">{row.to}</p>
                    <h3>{row.subject}</h3>
                    {row.preview && <p className="tv-sub">{row.preview}</p>}
                  </IonLabel>
                  <span slot="end" className="tv-muted drafts__when">
                    {formatReceived(d.savedAt)}
                  </span>
                  <IonButton
                    slot="end"
                    fill="clear"
                    aria-label={`Delete draft ${row.subject}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      dropDraft(d.key);
                    }}
                    data-testid="draft-delete"
                  >
                    <IonIcon slot="icon-only" icon={trashOutline} />
                  </IonButton>
                </IonItem>
              );
            })}
          </IonList>
        )}
      </IonContent>
    </IonPage>
  );
}
