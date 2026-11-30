import { IonContent, IonHeader, IonList, IonPage, IonTitle, IonToolbar } from '@ionic/react';
import { LoadState } from '../shell/LoadState';
import { TabBar } from '../shell/TabBar';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { MessageRow } from './MessageRow';
import { SweepFab } from './SweepFab';
import { useInbox } from './useInbox';
import { useKnownAddresses } from './knownSendersApi';
import { useSeenObserver } from './useSeenObserver';
import './inbox.css';

import type { InboxMode } from './useInbox';

const COPY = {
  inbox: { title: 'Inbox', tab: 'Mail', empty: 'Inbox clear', hint: 'Nothing left to read. Nice.' },
  kept: {
    title: 'Trove',
    tab: 'Trove',
    empty: 'Nothing kept yet',
    hint: 'Swipe a message right to keep it here.',
  },
} as const;

/** The unified inbox (every mailbox in one list, plus the sweep handle), or in
 * `kept` mode the trove: only what you've explicitly kept, no sweep. */
export function Inbox({ mode = 'inbox' }: { mode?: InboxMode }) {
  const inbox = useInbox(mode);
  const known = useKnownAddresses();
  const observe = useSeenObserver(inbox.markSeen);
  const copy = COPY[mode];
  useDocumentTitle(copy.title);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>{copy.title}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <div className="inbox__list">
          <LoadState
            status={inbox.status}
            onRetry={() => void inbox.refetch()}
            emptyTitle={copy.empty}
            emptyMessage={copy.hint}
          >
            <IonList lines="full" data-testid="inbox-list">
              {inbox.messages.map((m) => (
                <MessageRow
                  key={m.id}
                  message={m}
                  status={inbox.statusOf(m)}
                  known={known.has(m.fromAddress.toLowerCase())}
                  showKept={mode === 'inbox'}
                  observe={observe}
                  onToggleKept={inbox.toggleKept}
                  onArchive={inbox.archive}
                />
              ))}
            </IonList>
          </LoadState>
        </div>
      </IonContent>
      {mode === 'inbox' && <SweepFab count={inbox.pending.length} onSweep={inbox.sweep} />}
      <TabBar active={copy.tab} />
    </IonPage>
  );
}
