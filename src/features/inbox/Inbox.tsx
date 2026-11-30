import { IonContent, IonList, IonPage } from '@ionic/react';
import { useMailboxes } from '../settings/mailboxApi';
import { LoadState } from '../shell/LoadState';
import { TabBar } from '../shell/TabBar';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { InboxHeader } from './InboxHeader';
import { MessageRow } from './MessageRow';
import { SweepFab } from './SweepFab';
import { useInbox, type InboxMode } from './useInbox';
import { useKnownAddresses } from './knownSendersApi';
import { useMailboxFilter } from './useMailboxFilter';
import { useSeenObserver } from './useSeenObserver';
import './inbox.css';

const COPY = {
  inbox: { title: 'Inbox', tab: 'Mail', empty: 'Inbox clear', hint: 'Nothing left to read. Nice.' },
  kept: {
    title: 'Trove',
    tab: 'Trove',
    empty: 'Nothing kept yet',
    hint: 'Swipe a message right to keep it here.',
  },
  archive: {
    title: 'Archive',
    tab: 'Mail',
    empty: 'Nothing archived',
    hint: 'Swept messages land here. Restore brings one back.',
  },
} as const;

/** The unified inbox (every mailbox in one list, plus the sweep handle); in
 * `kept` mode the trove; in `archive` mode what the sweep took, with Restore. */
export function Inbox({ mode = 'inbox' }: { mode?: InboxMode }) {
  const filter = useMailboxFilter();
  const inbox = useInbox(mode, filter.selected);
  const mailboxes = useMailboxes();
  const known = useKnownAddresses();
  const observe = useSeenObserver(inbox.markSeen);
  const copy = COPY[mode];
  useDocumentTitle(copy.title);

  return (
    <IonPage>
      <InboxHeader
        mode={mode}
        title={copy.title}
        mailboxes={mailboxes.data ?? []}
        filter={filter}
      />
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
                  status={mode === 'archive' ? 'archived' : inbox.statusOf(m)}
                  known={known.has(m.fromAddress.toLowerCase())}
                  showKept={mode === 'inbox'}
                  observe={observe}
                  onToggleKept={inbox.toggleKept}
                  onArchive={inbox.archive}
                  onRestore={inbox.restore}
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
