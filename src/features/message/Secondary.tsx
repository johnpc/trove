import type { FolderRecord } from '../../lib/dataClient';
import type { InboxMessage } from '../inbox/triage';
import { MoreMenu } from './MoreMenu';
import { MoveMenu } from './MoveMenu';
import { ReplyForward } from './ReplyForward';

interface Props {
  m: InboxMessage;
  onToggleRead?: () => void;
  folders?: FolderRecord[];
  onMove?: (to: FolderRecord | null) => void;
  canReplyAll?: boolean;
}

/** Everything after Keep / Archive. */
export function Secondary({ m, onToggleRead, folders, onMove, canReplyAll }: Props) {
  return (
    <>
      {/* Tablet portrait: the secondaries take their own row under the pills.
          Phones: one row of five — Keep, Archive, Reply, Forward, More — the
          same five on every message; the rest waits behind More (CSS decides). */}
      <span className="mail__break" aria-hidden="true" />
      <ReplyForward m={m} onToggleRead={onToggleRead} canReplyAll={canReplyAll} />
      {onMove && !m.archivedAt && <MoveMenu m={m} folders={folders ?? []} onMove={onMove} />}
      <MoreMenu
        m={m}
        onToggleRead={onToggleRead}
        folders={folders}
        onMove={onMove}
        canReplyAll={canReplyAll}
      />
    </>
  );
}
