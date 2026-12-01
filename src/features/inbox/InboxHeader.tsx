import { IonBackButton, IonButtons, IonHeader, IonTitle, IonToolbar } from '@ionic/react';
import type { MailboxRecord } from '../../lib/dataClient';
import { useRailLayout } from '../shell/useWideLayout';
import { EditEnd, EditStart } from './EditButtons';
import { OfflineNote } from './OfflineNote';
import { useFolderRoute } from './folderRoute';
import { headingFor } from './headingFor';
import { ListSearch } from './ListSearch';
import { KindNote, KindSegment } from './KindFilter';
import type { Kind } from './kinds';
import type { InboxMode } from './useInbox';
import type { Selection } from './useSelection';

interface Props {
  mode: InboxMode;
  title: string;
  mailboxes: MailboxRecord[];
  filter: { selected: string | null; select: (id: string | null) => void };
  search: { value: string | null; set: (q: string | null) => void };
  /** The field is on screen (the phone hides it until the Search button). */
  showSearch: boolean;
  selection: Selection;
  /** Beside a sidebar there is no pull-down: the header carries the refresh. */
  refresh?: { fetching: boolean; onRefresh: () => void };
  /** The phone's search field is modal to the list: Cancel puts the rows back. */
  closeSearch: () => void;
  /** All / Unread / Kept / Seen: a segment beside a sidebar, a note on a phone. */
  kind: Kind;
  onKind: (k: Kind) => void;
}

/** The way back: "‹ Mailboxes" on a phone (Apple Mail's), "‹ Inbox" / "‹ Back"
 * beside a sidebar for the archive and a folder, nothing for the inbox itself. */
function ListBack({ mode, rail, owner }: { mode: InboxMode; rail: boolean; owner?: string }) {
  if (!rail) return <IonBackButton defaultHref="/mailboxes" text="Mailboxes" />;
  if (mode === 'inbox') return null;
  // A folder came from its mailbox's page: the way back says that page's name.
  return (
    <IonBackButton
      defaultHref="/inbox"
      text={mode === 'folder' ? (owner ?? 'Back') : 'All Inboxes'}
    />
  );
}

/** The list screen's header, Apple Mail's: "‹ Mailboxes" at the left on a
 * phone, the mailbox's own name as the title ("All Inboxes" when every mailbox
 * is in the list), and the search field under it when asked for. */
export function InboxHeader({
  mode,
  title,
  mailboxes,
  filter,
  search,
  showSearch,
  selection,
  refresh,
  closeSearch,
  kind,
  onKind,
}: Props) {
  const rail = useRailLayout();
  const chosen = mailboxes.find((m) => m.id === filter.selected)?.displayName;
  const route = useFolderRoute();
  const owner = mailboxes.find((m) => m.id === route.mailboxId)?.displayName;
  return (
    <IonHeader>
      <IonToolbar>
        {selection.active ? (
          <EditStart selection={selection} />
        ) : (
          <IonButtons slot="start">
            <ListBack mode={mode} rail={rail} owner={owner} />
          </IonButtons>
        )}
        <IonTitle data-testid="screen-title">
          {selection.active ? selection.title : headingFor(mode, chosen, title)}
        </IonTitle>
        <EditEnd selection={selection} refresh={refresh} />
      </IonToolbar>
      {showSearch && (
        <ListSearch
          mode={mode}
          rail={rail}
          value={search.value}
          onSearch={search.set}
          onClose={closeSearch}
        />
      )}
      {rail ? (
        <KindSegment kind={kind} onKind={onKind} />
      ) : (
        <KindNote kind={kind} onKind={onKind} />
      )}
      <OfflineNote />
    </IonHeader>
  );
}
