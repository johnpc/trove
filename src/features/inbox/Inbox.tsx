import { IonContent, IonPage } from '@ionic/react';
import { useMailboxes } from '../settings/mailboxApi';
import { Sidebar } from '../shell/Sidebar';
import { ListFooter } from './ListFooter';
import { PullToRefresh } from './PullToRefresh';
import { useState } from 'react';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { useRememberScreen } from '../shell/useRememberScreen';
import { useRailLayout, useWideLayout } from '../shell/useWideLayout';
import { InboxHeader } from './InboxHeader';
import { InboxList } from './InboxList';
import { InboxPane } from './InboxPane';
import { SweepFab } from './SweepFab';
import { useListCopy } from './listCopy';
import { useInbox, type InboxMode } from './useInbox';
import { useKnownAddresses } from './knownSendersApi';
import { useMailboxFilter } from './useMailboxFilter';
import { Navigate } from 'react-router-dom';
import { useComposing } from '../compose/useComposing';
import { inboxClasses } from './inboxClasses';
import { listTargets } from './listTargets';
import { useSearchParam } from './searchParam';
import { useListKind } from './useListKind';
import { usePane } from './usePane';
import { useSeenObserver } from './useSeenObserver';
import './inbox.css';

/** The unified inbox (every mailbox in one list, plus the sweep handle); in
 * `archive` mode what the sweep took, with Restore. Phones open a message on
 * its own page; wide screens open it in a reading pane beside the list. */
export function Inbox({ mode = 'inbox' }: { mode?: InboxMode }) {
  const filter = useMailboxFilter();
  const search = useSearchParam('q');
  const { kind, setKind } = useListKind();
  const wide = useWideLayout();
  const rail = useRailLayout();
  // The phone hides the search field until asked (Apple Mail's shape); a query
  // keeps it open. From the rail up it is always there.
  const [searchOpen, setSearchOpen] = useState(false);
  const composing = useComposing(mode, wide);
  const inbox = useInbox(mode, filter.selected, search.value ?? '', kind);
  const mailboxes = useMailboxes();
  const known = useKnownAddresses();
  const observe = useSeenObserver(inbox.markSeen);
  const { open, advance, status } = usePane(mode, inbox, wide && !composing.open);
  const rows = listTargets(wide, composing, open);
  const copy = useListCopy(mode);
  useDocumentTitle(copy.title);
  useRememberScreen();
  const cls = inboxClasses(mode, wide);
  if (composing.pageFor) return <Navigate to={composing.pageFor} replace />;

  return (
    <IonPage className={cls.page}>
      <Sidebar />
      <InboxHeader
        mode={mode}
        title={copy.title}
        mailboxes={mailboxes.data ?? []}
        filter={filter}
        search={search}
        showSearch={rail || searchOpen || !!search.value}
      />
      <IonContent scrollY={!wide}>
        {!wide && <PullToRefresh onRefresh={() => inbox.refetch().then(() => undefined)} />}
        <div className={cls.layout}>
          <InboxList
            inbox={inbox}
            mode={mode}
            known={known}
            observe={observe}
            hrefFor={rows.hrefFor}
            selected={rows.selected}
            empty={copy.emptyFor(search.value)}
          />
          {wide && (
            <InboxPane
              composing={composing}
              pane={{ open, advance, status }}
              restore={inbox.restore}
            />
          )}
        </div>
      </IonContent>
      {/* The pill belongs to the list column, so it stays while a draft is open
          beside it: the list is still live, and the app's main control going
          quietly missing read as a broken screen. (A narrow screen writes on
          its own page, where this list is not rendered at all.) */}
      {mode === 'inbox' && <SweepFab count={inbox.pending.length} onSweep={inbox.sweep} />}
      {!rail && (
        <ListFooter kind={kind} onKind={setKind} onSearch={() => setSearchOpen((o) => !o)} />
      )}
    </IonPage>
  );
}
