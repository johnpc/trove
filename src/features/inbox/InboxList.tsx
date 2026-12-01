import { IonList } from '@ionic/react';
import { LoadState } from '../shell/LoadState';
import { ListStatus } from './ListStatus';
import { MessageRow } from './MessageRow';
import { useAddressee } from './useAddressee';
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
}: Props) {
  const addressee = useAddressee();
  // Only the inbox has a sweep pill under the list; the other lists end with the toast slot.
  return (
    <div className={mode === 'inbox' ? 'inbox__list' : 'inbox__list inbox__list--archive'}>
      <LoadState
        status={inbox.status}
        onRetry={() => void inbox.refetch()}
        emptyTitle={empty.title}
        emptyMessage={empty.hint}
      >
        <IonList lines="full" data-testid="inbox-list">
          {inbox.messages.map((m) => (
            <MessageRow
              key={m.id}
              message={m}
              status={mode === 'archive' ? 'archived' : inbox.statusOf(m)}
              known={known.has(m.fromAddress.toLowerCase())}
              addressee={addressee(m)}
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
        <ListStatus count={inbox.messages.length} />
      </LoadState>
    </div>
  );
}
