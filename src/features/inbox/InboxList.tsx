import { IonList } from '@ionic/react';
import { LoadState } from '../shell/LoadState';
import { MessageRow } from './MessageRow';
import type { useInbox } from './useInbox';

interface Props {
  inbox: ReturnType<typeof useInbox>;
  archiveMode: boolean;
  known: Set<string>;
  observe: (el: HTMLElement | null) => void;
  hrefFor: (id: string) => string;
  selected: string | null;
  empty: { title: string; hint: string };
}

/** The message list column, in every mode and at every width. */
export function InboxList({ inbox, archiveMode, known, observe, hrefFor, selected, empty }: Props) {
  return (
    <div className={archiveMode ? 'inbox__list inbox__list--archive' : 'inbox__list'}>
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
              status={archiveMode ? 'archived' : inbox.statusOf(m)}
              known={known.has(m.fromAddress.toLowerCase())}
              href={hrefFor(m.id)}
              selected={m.id === selected}
              observe={observe}
              onToggleKept={inbox.toggleKept}
              onArchive={inbox.archive}
              onRestore={inbox.restore}
            />
          ))}
        </IonList>
      </LoadState>
    </div>
  );
}
