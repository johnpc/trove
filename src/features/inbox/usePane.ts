import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import type { MessageStatus } from '../../state/message';
import { isListPath } from '../compose/composeInPane';
import type { InboxMode, useInbox } from './useInbox';
import { useInboxKeys } from './useInboxKeys';
import { useSelectedMessage } from './useSelectedMessage';

/** Rows outside the inbox wear the list's status; inbox rows their own. */
const STATUS_OF: Partial<Record<InboxMode, MessageStatus>> = {
  archive: 'archived',
  folder: 'filed',
};

/** The wide layout's open message: which row it is, its triage state for the
 * pane's status line, the keyboard, and closing the pane when the message
 * leaves this list. Only the page for the CURRENT route may react — Ionic
 * keeps previous pages mounted, and a hidden Archive page would otherwise clear
 * the inbox's selection because the id is not in its list. */
export function usePane(mode: InboxMode, inbox: ReturnType<typeof useInbox>, wide: boolean) {
  const open = useSelectedMessage();
  const { pathname } = useLocation();
  // This instance belongs to one list route (inbox, archive, or the folder
  // route — which Ionic reuses from one folder to the next); it is current only
  // while the location is one of its own paths. Two routes render the inbox, so
  // a mode check alone would let two pages answer one keypress.
  const active = wide && isListPath(mode, pathname);
  // Archived and filed rows are out of the inbox: `e` brings one back, keep is moot.
  const archiveMode = mode !== 'inbox';

  const keys = useInboxKeys({
    enabled: active,
    messages: inbox.messages,
    selected: open.selected,
    select: open.select,
    // In the Archive, `e` brings a message back; keep is not a decision there.
    archive: archiveMode ? inbox.restore : inbox.archive,
    keep: archiveMode ? () => undefined : inbox.toggleKept,
  });

  const openRow = inbox.messages.find((m) => m.id === open.selected);
  const settled = inbox.status === 'ready' || inbox.status === 'empty';
  useEffect(() => {
    if (active && open.selected && settled && !openRow) open.clear();
  }, [active, open, settled, openRow]);

  let status: MessageStatus | null = null;
  if (openRow) status = STATUS_OF[mode] ?? inbox.statusOf(openRow);
  return { open, advance: keys.advance, status };
}
