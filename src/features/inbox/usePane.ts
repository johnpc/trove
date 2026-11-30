import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import type { MessageStatus } from '../../state/message';
import type { InboxMode, useInbox } from './useInbox';
import { useInboxKeys } from './useInboxKeys';
import { useSelectedMessage } from './useSelectedMessage';

/** The wide layout's open message: which row it is, its triage state for the
 * pane's status line, the keyboard, and closing the pane when the message
 * leaves this list. Only the page for the CURRENT route may react — Ionic
 * keeps previous pages mounted, and a hidden Archive page would otherwise clear
 * the inbox's selection because the id is not in its list. */
export function usePane(mode: InboxMode, inbox: ReturnType<typeof useInbox>, wide: boolean) {
  const open = useSelectedMessage();
  const { pathname } = useLocation();
  const current = mode === 'archive' ? pathname === '/archive' : pathname !== '/archive';
  const active = wide && current;

  const keys = useInboxKeys({
    enabled: active,
    messages: inbox.messages,
    selected: open.selected,
    select: open.select,
    archive: inbox.archive,
    keep: inbox.toggleKept,
  });

  const openRow = inbox.messages.find((m) => m.id === open.selected);
  const settled = inbox.status === 'ready' || inbox.status === 'empty';
  useEffect(() => {
    if (active && open.selected && settled && !openRow) open.clear();
  }, [active, open, settled, openRow]);

  let status: MessageStatus | null = null;
  if (openRow) status = mode === 'archive' ? 'archived' : inbox.statusOf(openRow);
  return { open, advance: keys.advance, status };
}
