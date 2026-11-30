import { useCallback, useMemo } from 'react';
import { loadStatus } from '../../state/load';
import { messageStatus, type MessageStatus } from '../../state/message';
import { useInboxMessages } from './inboxApi';
import { keptOnly, sweepTargets, type InboxMessage } from './triage';
import { useSeen } from './seenSession';
import { useTriageActions } from './useTriageActions';

export type InboxMode = 'inbox' | 'kept';

/** Inbox screen orchestration: the list, what the sweep would archive, and the
 * row/FAB actions. Components only render what this returns. */
export function useInbox(mode: InboxMode = 'inbox') {
  const q = useInboxMessages();
  const seen = useSeen();
  const { markSeen, toggleKept, archiveMany } = useTriageActions();
  const messages = useMemo(() => {
    const all = q.data ?? [];
    return mode === 'kept' ? keptOnly(all) : all;
  }, [q.data, mode]);
  const pending = useMemo(() => sweepTargets(messages, seen), [messages, seen]);
  /** The row's status, with this session's seen set folded in. */
  const statusOf = useCallback(
    (m: InboxMessage): MessageStatus => messageStatus(m, seen.has(m.id)),
    [seen],
  );
  const status = loadStatus({
    isLoading: q.isLoading,
    isError: q.isError,
    isEmpty: messages.length === 0,
  });

  const byId = useCallback((id: string) => messages.find((m) => m.id === id), [messages]);

  const markSeenById = useCallback(
    (id: string) => {
      const m = byId(id);
      if (m) markSeen(m);
    },
    [byId, markSeen],
  );

  const toggleKeptById = useCallback(
    (id: string) => {
      const m = byId(id);
      if (m) toggleKept(m);
    },
    [byId, toggleKept],
  );

  const archiveById = useCallback(
    (id: string) => {
      const m = byId(id);
      if (m) archiveMany([m]);
    },
    [byId, archiveMany],
  );

  const sweep = useCallback(() => archiveMany(pending), [archiveMany, pending]);

  return {
    messages,
    pending,
    status,
    statusOf,
    refetch: q.refetch,
    markSeen: markSeenById,
    toggleKept: toggleKeptById,
    archive: archiveById,
    sweep,
  };
}
