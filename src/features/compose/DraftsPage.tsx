import { IonContent, IonHeader, IonList, IonPage, IonTitle, IonToolbar } from '@ionic/react';
import { documentTextOutline } from 'ionicons/icons';
import { EmptyState } from '../shell/EmptyState';
import { PhoneBack } from '../shell/PhoneBack';
import { Sidebar } from '../shell/Sidebar';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { DraftItem } from './DraftItem';
import { draftCount } from './draftRow';
import { dropDraft } from './draftStore';
import { useSavedDrafts } from './useSavedDrafts';
import '../inbox/inbox.css';
import '../inbox/messageRow.css';

/** Mail's Drafts: every message put down for later, newest first. A tap
 * reopens it as it was. It wears the same column and rows as the mail lists —
 * a screen reached from the same sidebar should not be a different app. */
export function DraftsPage() {
  const drafts = useSavedDrafts();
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
        <div className="inbox__list inbox__list--archive">
          {drafts.length === 0 ? (
            <EmptyState
              icon={documentTextOutline}
              title="No drafts"
              message="A message you put down with Save Draft waits here."
              testId="drafts-empty"
            />
          ) : (
            <>
              <IonList lines="full" data-testid="drafts-list">
                {drafts.map((d) => (
                  <DraftItem key={d.key} d={d} onDelete={dropDraft} />
                ))}
              </IonList>
              {/* Every list in the app ends with a word about itself; a list
                  that just stops reads as cut off. Drafts have no sync to
                  report, so it is the count alone. */}
              <p className="inbox__status tv-muted" role="status" data-testid="drafts-count">
                {draftCount(drafts.length)}
              </p>
            </>
          )}
        </div>
      </IonContent>
    </IonPage>
  );
}
