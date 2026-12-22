import { IonContent, IonPage } from '@ionic/react';
import { Sidebar } from '../shell/Sidebar';
import { PullToRefresh } from './PullToRefresh';
import { InboxHeader } from './InboxHeader';
import { InboxBody } from './InboxBody';
import { InboxList } from './InboxList';
import { InboxPane } from './InboxPane';
import { SweepFab } from './SweepFab';
import { Navigate } from 'react-router-dom';
import { ListBottom } from './ListBottom';
import type { InboxMode } from './useInbox';
import { useListScreen } from './useListScreen';
import './inbox.css';

/** The unified inbox (every mailbox in one list, plus the sweep handle); in
 * `archive` mode what the sweep took, with Restore. Phones open a message on
 * its own page; wide screens open it in a reading pane beside the list. */
export function Inbox({ mode = 'inbox' }: { mode?: InboxMode }) {
  const s = useListScreen(mode);
  if (s.composing.pageFor) return <Navigate to={s.composing.pageFor} replace />;

  return (
    <IonPage className={s.cls.page}>
      <Sidebar />
      <InboxHeader
        mode={mode}
        title={s.copy.title}
        mailboxes={s.mailboxes.data ?? []}
        filter={s.filter}
        search={s.search}
        showSearch={s.showSearch}
        selection={s.selection}
        refresh={s.refresh}
        closeSearch={s.closeSearch}
        kind={s.kind}
        onKind={s.setKind}
      />
      <IonContent scrollY={!s.wide}>
        {!s.wide && <PullToRefresh onRefresh={() => s.inbox.refetch().then(() => undefined)} />}
        <InboxBody
          layout={s.cls.layout}
          list={
            <InboxList
              inbox={s.inbox}
              selection={s.selection}
              mode={mode}
              known={s.known}
              observe={s.observe}
              hrefFor={s.rows.hrefFor}
              selected={s.rows.selected}
              empty={s.copy.emptyFor(s.search.value, s.remote.searching || s.remote.settling)}
              elsewhere={s.elsewhere}
              remote={{
                searching: s.remote.searching || s.remote.settling,
                failed: s.remote.failed,
              }}
              place={{ mode, folderId: s.folderId }}
            />
          }
          pane={
            s.wide && <InboxPane composing={s.composing} pane={s.pane} restore={s.inbox.restore} />
          }
        />
      </IonContent>
      {/* The pill belongs to the list column, so it stays while a draft is open
          beside it: the list is still live, and the app's main control going
          quietly missing read as a broken screen. (A narrow screen writes on
          its own page, where this list is not rendered at all.) */}
      {mode === 'inbox' && !s.selection.active && (
        <SweepFab count={s.inbox.pending.length} onSweep={s.inbox.sweep} />
      )}
      <ListBottom
        selection={s.selection}
        rail={s.rail}
        kind={s.kind}
        onKind={s.setKind}
        onSearch={s.toggleSearch}
      />
    </IonPage>
  );
}
