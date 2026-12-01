import { IonContent, IonHeader, IonList, IonPage, IonTitle, IonToolbar } from '@ionic/react';
import { documentTextOutline } from 'ionicons/icons';
import { Navigate } from 'react-router-dom';
import { EmptyState } from '../shell/EmptyState';
import { PhoneBack } from '../shell/PhoneBack';
import { Sidebar } from '../shell/Sidebar';
import { DraftItem } from './DraftItem';
import { DraftsPane } from './DraftsPane';
import { draftCount } from './draftRow';
import { dropDraft } from './draftStore';
import { useDraftsScreen } from './useDraftsScreen';
import '../inbox/inbox.css';
import '../inbox/messageRow.css';

/** Mail's Drafts: every message put down for later, newest first. It wears the
 * same column, rows and pane as the mail lists — a screen reached from the
 * same sidebar should not be a different app. */
export function DraftsPage() {
  const s = useDraftsScreen();
  if (s.pageFor) return <Navigate to={s.pageFor} replace />;
  return (
    <IonPage className={`drafts-page inbox-page${s.wide ? ' inbox-page--wide' : ''}`}>
      <Sidebar />
      <IonHeader>
        <IonToolbar>
          <PhoneBack href="/mailboxes" text="Mailboxes" />
          <IonTitle data-testid="screen-title">Drafts</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent scrollY={!s.wide}>
        <div className="inbox__layout">
          <div className="inbox__list inbox__list--archive">
            {s.drafts.length === 0 ? (
              <EmptyState
                icon={documentTextOutline}
                title="No drafts"
                message="A message you put down with Save Draft waits here."
                testId="drafts-empty"
              />
            ) : (
              <>
                <IonList lines="full" data-testid="drafts-list">
                  {s.drafts.map((d) => (
                    <DraftItem
                      key={d.key}
                      d={d}
                      href={s.hrefFor(d.search)}
                      selected={d.key === s.selected}
                      onDelete={dropDraft}
                    />
                  ))}
                </IonList>
                {/* Every list in the app ends with a word about itself; a list
                    that just stops reads as cut off. Drafts have no sync to
                    report, so it is the count alone. */}
                <p className="inbox__status tv-muted" role="status" data-testid="drafts-count">
                  {draftCount(s.drafts.length)}
                </p>
              </>
            )}
          </div>
          {s.wide && <DraftsPane open={s.open} />}
        </div>
      </IonContent>
    </IonPage>
  );
}
