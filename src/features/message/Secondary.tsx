import type { FolderRecord } from '../../lib/dataClient';
import type { InboxMessage } from '../inbox/triage';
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
      <ReplyForward m={m} onToggleRead={onToggleRead} canReplyAll={canReplyAll} />
      {onMove && !m.archivedAt && <MoveMenu m={m} folders={folders ?? []} onMove={onMove} />}
    </>
  );
}
