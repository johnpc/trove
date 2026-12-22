import { IonList } from '@ionic/react';
import { LoadState } from '../shell/LoadState';
import { ListStatus } from './ListStatus';
import { OtherMatches } from './OtherMatches';
import { placeOf, type ListPlace } from './placeOf';
import { SearchStatus } from './SearchStatus';
import { useFolders } from './folderApi';
import { MessageRow } from './MessageRow';
import { useAddressee } from './useAddressee';
import { useFirstPaint } from './useFirstPaint';
import type { Selection } from './useSelection';
import type { InboxMode, useInbox } from './useInbox';

interface Props {
  inbox: ReturnType<typeof useInbox>;
  selection: Selection;
  mode: InboxMode;
  known: Set<string>;
  observe: (el: HTMLElement | null) => void;
  hrefFor: (id: string) => string;
  selected: string | null;
  empty: { title: string; hint: string };
  /** What the same words find in the Archive (search is the way back). */
  elsewhere: { count: number; href: string };
  /** The mail server's side of a search: still being asked, or could not be. */
  remote: { searching: boolean; failed: boolean };
  /** Which list this is, so a row from elsewhere can say where it lives. */
  place: ListPlace;
}

/** The message list column, in every mode and at every width. */
export function InboxList({
  inbox,
  selection,
  mode,
  known,
  observe,
  hrefFor,
  selected,
  empty,
  elsewhere,
  remote,
  place,
}: Props) {
  const addressee = useAddressee();
  const folders = useFolders().data;
  // A screenful on the way in, the rest once the page has arrived.
  const painted = useFirstPaint(inbox.messages.length);
  // Only the inbox has a sweep pill under the list; the other lists end with the toast slot.
  return (
    <div className={mode === 'inbox' ? 'inbox__list' : 'inbox__list inbox__list--archive'}>
      <LoadState
        status={inbox.status}
        onRetry={() => void inbox.refetch()}
        emptyTitle={empty.title}
        emptyMessage={empty.hint}
        /* Nothing here, but the words find mail in the Archive: say so where
           the reader is looking, not only under a list they cannot see. */
        emptyExtra={
          <>
            <SearchStatus {...remote} />
            <OtherMatches {...elsewhere} />
          </>
        }
      >
        <IonList lines="full" data-testid="inbox-list">
          {inbox.messages.slice(0, painted).map((m) => (
            <MessageRow
              key={m.id}
              message={m}
              status={mode === 'archive' ? 'archived' : inbox.statusOf(m)}
              known={known.has(m.fromAddress.toLowerCase())}
              addressee={addressee(m)}
              place={placeOf(m, place, folders)}
              href={hrefFor(m.id)}
              selected={m.id === selected}
              observe={observe}
              onOpen={inbox.open}
              onToggleKept={inbox.toggleKept}
              onArchive={inbox.archive}
              onToggleRead={inbox.toggleRead}
              onRestore={inbox.restore}
              select={
                selection.active
                  ? { chosen: selection.has(m.id), toggle: selection.toggle }
                  : undefined
              }
            />
          ))}
        </IonList>
        <SearchStatus {...remote} />
        <OtherMatches {...elsewhere} />
        <ListStatus count={inbox.messages.length} />
      </LoadState>
    </div>
  );
}
