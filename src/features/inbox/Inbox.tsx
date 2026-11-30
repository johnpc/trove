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
import { useListCopy } from './listCopy';
import { useInbox, type InboxMode } from './useInbox';
import { useKnownAddresses } from './knownSendersApi';
import { useMailboxFilter } from './useMailboxFilter';
import { Navigate } from 'react-router-dom';
import { ComposePane } from '../compose/ComposePane';
import { useComposing } from '../compose/useComposing';
import { listTargets } from './listTargets';
import { useSearchParam } from './searchParam';
import { usePane } from './usePane';
import { useSeenObserver } from './useSeenObserver';
import './inbox.css';

/** The unified inbox (every mailbox in one list, plus the sweep handle); in
 * `archive` mode what the sweep took, with Restore. Phones open a message on
 * its own page; wide screens open it in a reading pane beside the list. */
export function Inbox({ mode = 'inbox' }: { mode?: InboxMode }) {
  const filter = useMailboxFilter();
  const search = useSearchParam('q');
  const wide = useWideLayout();
  const composing = useComposing(mode, wide);
  const inbox = useInbox(mode, filter.selected, search.value ?? '');
  const mailboxes = useMailboxes();
  const known = useKnownAddresses();
  const observe = useSeenObserver(inbox.markSeen);
  const { open, advance, status } = usePane(mode, inbox, wide && !composing.open);
  const rows = listTargets(wide, composing, open);
  const copy = useListCopy(mode);
  useDocumentTitle(copy.title);
  if (composing.pageFor) return <Navigate to={composing.pageFor} replace />;

  return (
    <IonPage className={`inbox-page inbox-page--${mode}${wide ? ' inbox-page--wide' : ''}`}>
      <Sidebar />
      <InboxHeader
        mode={mode}
        title={copy.title}
        mailboxes={mailboxes.data ?? []}
        filter={filter}
        search={search}
      />
      <IonContent scrollY={!wide}>
        <div className={`inbox__layout${inbox.status === 'empty' ? ' inbox__layout--empty' : ''}`}>
          <InboxList
            inbox={inbox}
            mode={mode}
            known={known}
            observe={observe}
            hrefFor={rows.hrefFor}
            selected={rows.selected}
            empty={
              search.value
                ? { title: 'Nothing matches', hint: `No mail here mentions “${search.value}”.` }
                : { title: copy.empty, hint: copy.hint }
            }
          />
          {wide && composing.open && <ComposePane />}
          {wide && !composing.open && inbox.status !== 'empty' && (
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
      {/* The pill belongs to the list column, so it stays while a draft is open
          beside it: the list is still live, and the app's main control going
          quietly missing read as a broken screen. (A narrow screen writes on
          its own page, where this list is not rendered at all.) */}
      {mode === 'inbox' && <SweepFab count={inbox.pending.length} onSweep={inbox.sweep} />}
      <TabBar active="Mail" />
    </IonPage>
  );
}
