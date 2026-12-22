import { useMemo } from 'react';
import { useArchivedMessages } from './archiveApi';
import { matching } from './triage';
import type { InboxMode } from './useInbox';

/** How many messages the same words find in the OTHER place mail lives. With
 * no Trash and a sweep that archives what you have seen, the Archive is where
 * a message goes — so a search of the inbox that finds nothing has to say so,
 * instead of leaving the reader to guess where it went. Only fetched while
 * something is actually being searched for. */
export function useOtherMatches(mode: InboxMode, query: string, shown: ReadonlySet<string>) {
  const q = query.trim();
  const archived = useArchivedMessages(mode !== 'archive' && q.length > 1);
  // What the server found is already in the list, wherever it lives: only
  // archive matches the list does NOT show are "elsewhere".
  const count = useMemo(
    () =>
      q.length > 1 ? matching(archived.data ?? [], q).filter((m) => !shown.has(m.id)).length : 0,
    [archived.data, q, shown],
  );
  return { count, href: `/archive?q=${encodeURIComponent(q)}` };
}
