import { IonContent, IonPage } from '@ionic/react';
import { useMailboxes } from '../settings/mailboxApi';
import { Sidebar } from '../shell/Sidebar';
import { TabBar } from '../shell/TabBar';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { useWideLayout } from '../shell/useWideLayout';
import { InboxHeader } from './InboxHeader';
import { InboxList } from './InboxList';
import { ReadingPane } from './ReadingPane';
import { SweepFab } from './SweepFab';
import { useFolders } from './folderApi';
import { useFolderRoute, useInbox, type InboxMode } from './useInbox';
import { useKnownAddresses } from './knownSendersApi';
import { useMailboxFilter } from './useMailboxFilter';
import { useSearchParam } from './searchParam';
import { usePane } from './usePane';
import { useSeenObserver } from './useSeenObserver';
import './inbox.css';

const COPY = {
  inbox: { title: 'Inbox', empty: 'Inbox clear', hint: 'Nothing left to read. Nice.' },
  archive: {
    title: 'Archive',
    empty: 'Nothing archived',
    hint: 'Swept messages land here. Restore brings one back.',
  },
  folder: {
    title: 'Folder',
    empty: 'Nothing filed here',
    hint: 'Move a message here from its page, or with the Move action.',
  },
} as const;

/** The unified inbox (every mailbox in one list, plus the sweep handle); in
 * `archive` mode what the sweep took, with Restore. Phones open a message on
 * its own page; wide screens open it in a reading pane beside the list. */
export function Inbox({ mode = 'inbox' }: { mode?: InboxMode }) {
  const filter = useMailboxFilter();
  const search = useSearchParam('q');
  const inbox = useInbox(mode, filter.selected, search.value ?? '');
  const mailboxes = useMailboxes();
  const known = useKnownAddresses();
  const observe = useSeenObserver(inbox.markSeen);
  const wide = useWideLayout();
  const { open, advance, status } = usePane(mode, inbox, wide);
  const route = useFolderRoute();
  const folders = useFolders();
  const folderName = folders.data?.find(
    (f) => f.mailboxId === route.mailboxId && f.externalId === route.folderId,
  )?.name;
  const copy = {
    ...COPY[mode],
    title: mode === 'folder' ? (folderName ?? 'Folder') : COPY[mode].title,
  };
  useDocumentTitle(copy.title);

  return (
    <IonPage className={wide ? 'inbox-page inbox-page--wide' : 'inbox-page'}>
      <Sidebar />
      <InboxHeader
        mode={mode}
        title={copy.title}
        mailboxes={mailboxes.data ?? []}
        filter={filter}
        search={search}
      />
      <IonContent scrollY={!wide}>
        <div className="inbox__layout">
          <InboxList
            inbox={inbox}
            mode={mode}
            known={known}
            observe={observe}
            hrefFor={wide ? open.hrefFor : (id) => `/mail/${id}`}
            selected={wide ? open.selected : null}
            empty={
              search.value
                ? { title: 'Nothing matches', hint: `No mail here mentions “${search.value}”.` }
                : { title: copy.empty, hint: copy.hint }
            }
          />
          {wide && (
            <ReadingPane
              id={open.selected}
              status={status}
              onArchived={advance}
              onRestore={(id) => {
                advance();
                inbox.restore(id);
              }}
            />
          )}
        </div>
      </IonContent>
      {mode === 'inbox' && <SweepFab count={inbox.pending.length} onSweep={inbox.sweep} />}
      <TabBar active="Mail" />
    </IonPage>
  );
}
