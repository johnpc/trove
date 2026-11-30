import { mailOpenOutline } from 'ionicons/icons';
import type { MessageStatus } from '../../state/message';
import { MessageActions, MessageArticle } from '../message/MessageView';
import { StateLine } from '../message/StateLine';
import { useMessageView } from '../message/useMessageView';
import { EmptyState } from '../shell/EmptyState';
import { LoadState } from '../shell/LoadState';
import '../message/messageDetail.css';

interface Props {
  id: string | null;
  /** The open row's triage state, or null when it is not in this list. */
  status: MessageStatus | null;
  /** The list beside this pane has nothing in it: there is nothing to invite
   * the reader to pick, and two empty states on one screen read as broken. */
  listEmpty?: boolean;
  onArchived: () => void;
  onRestore: (id: string) => void;
}

/** The right-hand pane on wide screens: the open message, or an invitation. */
export function ReadingPane({ id, status, listEmpty = false, onArchived, onRestore }: Props) {
  return (
    <section className="inbox__pane" aria-label="Message" data-testid="reading-pane">
      {id ? (
        <OpenMessage id={id} status={status} onArchived={onArchived} onRestore={onRestore} />
      ) : (
        !listEmpty && (
          <EmptyState
            icon={mailOpenOutline}
            title="Nothing open"
            message="Pick a message to read it here. ↑↓ to move, e to archive, k to keep."
            testId="pane-empty"
          />
        )
      )}
    </section>
  );
}

function OpenMessage({ id, status, onArchived, onRestore }: Props & { id: string }) {
  const {
    message: m,
    status: load,
    refetch,
    keep,
    archive,
    toggleRead,
    folders,
    moveTo,
    selves,
    canReplyAll,
  } = useMessageView(id, onArchived);

  return (
    <LoadState status={load} onRetry={() => void refetch()} emptyTitle="This email is gone">
      {m && (
        <>
          <div className="inbox__pane-actions">
            <MessageActions
              m={m}
              onKeep={keep}
              onArchive={archive}
              onRestore={() => onRestore(id)}
              onToggleRead={toggleRead}
              folders={folders}
              onMove={moveTo}
              canReplyAll={canReplyAll}
            />
            {status && <StateLine m={m} status={status} />}
          </div>
          <MessageArticle m={m} selves={selves} />
        </>
      )}
    </LoadState>
  );
}
