import { IonContent, IonPage } from '@ionic/react';
import { useEffect } from 'react';
import { useMailboxes } from '../settings/mailboxApi';
import { Sidebar } from '../shell/Sidebar';
import { TabBar } from '../shell/TabBar';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { useWideLayout } from '../shell/useWideLayout';
import { InboxHeader } from './InboxHeader';
import { InboxList } from './InboxList';
import { ReadingPane } from './ReadingPane';
import { SweepFab } from './SweepFab';
import { useInbox, type InboxMode } from './useInbox';
import { useInboxKeys } from './useInboxKeys';
import { useKnownAddresses } from './knownSendersApi';
import { useMailboxFilter } from './useMailboxFilter';
import { useSeenObserver } from './useSeenObserver';
import { useSelectedMessage } from './useSelectedMessage';
import './inbox.css';

const COPY = {
  inbox: { title: 'Inbox', empty: 'Inbox clear', hint: 'Nothing left to read. Nice.' },
  archive: {
    title: 'Archive',
    empty: 'Nothing archived',
    hint: 'Swept messages land here. Restore brings one back.',
  },
} as const;

/** The unified inbox (every mailbox in one list, plus the sweep handle); in
 * `archive` mode what the sweep took, with Restore. Phones open a message on
 * its own page; wide screens open it in a reading pane beside the list. */
export function Inbox({ mode = 'inbox' }: { mode?: InboxMode }) {
  const filter = useMailboxFilter();
  const inbox = useInbox(mode, filter.selected);
  const mailboxes = useMailboxes();
  const known = useKnownAddresses();
  const observe = useSeenObserver(inbox.markSeen);
  const wide = useWideLayout();
  const open = useSelectedMessage();
  const keys = useInboxKeys({
    enabled: wide,
    messages: inbox.messages,
    selected: open.selected,
    select: open.select,
    archive: inbox.archive,
    keep: inbox.toggleKept,
  });
  const copy = COPY[mode];
  useDocumentTitle(copy.title);

  // The open message left this list (swept, swiped, restored elsewhere): close the pane.
  const openRow = inbox.messages.find((m) => m.id === open.selected);
  const listSettled = inbox.status === 'ready' || inbox.status === 'empty';
  useEffect(() => {
    if (wide && open.selected && listSettled && !openRow) open.clear();
  }, [wide, open, listSettled, openRow]);

  return (
    <IonPage className={wide ? 'inbox-page inbox-page--wide' : 'inbox-page'}>
      <Sidebar />
      <InboxHeader
        mode={mode}
        title={copy.title}
        mailboxes={mailboxes.data ?? []}
        filter={filter}
      />
      <IonContent scrollY={!wide}>
        <div className="inbox__layout">
          <InboxList
            inbox={inbox}
            archiveMode={mode === 'archive'}
            known={known}
            observe={observe}
            hrefFor={wide ? open.hrefFor : (id) => `/mail/${id}`}
            selected={wide ? open.selected : null}
            empty={{ title: copy.empty, hint: copy.hint }}
          />
          {wide && (
            <ReadingPane
              id={open.selected}
              status={openRow ? (mode === 'archive' ? 'archived' : inbox.statusOf(openRow)) : null}
              onArchived={keys.advance}
              onRestore={inbox.restore}
            />
          )}
        </div>
      </IonContent>
      {mode === 'inbox' && <SweepFab count={inbox.pending.length} onSweep={inbox.sweep} />}
      <TabBar active="Mail" />
    </IonPage>
  );
}
