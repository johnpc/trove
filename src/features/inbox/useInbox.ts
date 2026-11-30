import { useCallback, useMemo } from 'react';
import { loadStatus } from '../../state/load';
import { messageStatus, type MessageStatus } from '../../state/message';
import { useArchivedMessages, useRestoreFromArchive } from './archiveApi';
import { useInboxMessages } from './inboxApi';
import { useSeen } from './seenSession';
import { type InboxMessage, inMailbox, matching, restoredLabel, sweepTargets } from './triage';
import { useTriageActions } from './useTriageActions';
import { showToast } from '../shell/toastBus';

export type InboxMode = 'inbox' | 'archive';

/** Inbox screen orchestration: the list (inbox, trove, or archive), optionally
 * one mailbox of it, what the sweep would archive, and the row/FAB actions.
 * Components only render what this returns. */
export function useInbox(
  mode: InboxMode = 'inbox',
  mailboxId: string | null = null,
  query: string = '',
) {
  const live = useInboxMessages();
  const archived = useArchivedMessages(mode === 'archive');
  const q = mode === 'archive' ? archived : live;
  const seen = useSeen();
  const { markSeen, toggleKept, archiveMany } = useTriageActions();
  const restoreOne = useRestoreFromArchive();

  // The sweep works on what is on screen: a search narrows it too.
  const messages = useMemo(
    () => matching(inMailbox(q.data ?? [], mailboxId), query),
    [q.data, mailboxId, query],
  );
  const pending = useMemo(
    () => (mode === 'inbox' ? sweepTargets(messages, seen) : []),
    [messages, seen, mode],
  );
  const status = loadStatus({
    isLoading: q.isLoading,
    isError: q.isError,
    isEmpty: messages.length === 0,
  });

  /** The row's status, with this session's seen set folded in. */
  const statusOf = useCallback(
    (m: InboxMessage): MessageStatus => messageStatus(m, seen.has(m.id)),
    [seen],
  );
  const byId = useCallback((id: string) => messages.find((m) => m.id === id), [messages]);
  const withRow = useCallback(
    (fn: (m: InboxMessage) => void) => (id: string) => {
      const m = byId(id);
      if (m) fn(m);
    },
    [byId],
  );

  return {
    messages,
    pending,
    status,
    statusOf,
    refetch: q.refetch,
    // Archived rows are never "seen": the list is for finding, not triage.
    markSeen: mode === 'archive' ? () => undefined : withRow(markSeen),
    toggleKept: withRow(toggleKept),
    archive: withRow((m) => archiveMany([m])),
    restore: withRow((m) => {
      restoreOne.mutate(m);
      // Replaces a lingering "Archived · Undo": undoing now would be a no-op.
      showToast(restoredLabel(1));
    }),
    sweep: useCallback(() => archiveMany(pending), [archiveMany, pending]),
  };
}
