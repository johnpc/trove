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

/** The row's classes: its status, plus unread (the provider's), selected (open
 * in the pane) and selecting (the list is being edited) when they apply. */
export function rowClassName(
  status: MessageStatus,
  flags: { read?: boolean | null; selected?: boolean; selecting?: boolean },
) {
  return [
    'row',
    `row--${status}`,
    !flags.read && 'row--unread',
    flags.selected && 'row--selected',
    flags.selecting && 'row--selecting',
  ]
    .filter(Boolean)
    .join(' ');
}
