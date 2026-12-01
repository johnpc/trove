import type { MessageStatus } from '../../state/message';

/** What a row's status means for its own rendering: a filed or archived row is
 * out of the inbox (one action brings it back) and keeps its own Keep flag, so
 * the outcome of bringing it back stays legible. */
export function rowFlags(status: MessageStatus, kept: boolean | null | undefined) {
  const archived = status === 'archived' || status === 'filed';
  return {
    seen: status === 'seen',
    archived,
    kept: status === 'kept' || (archived && kept === true),
    restoreLabel: status === 'filed' ? 'To inbox' : 'Restore',
  };
}
