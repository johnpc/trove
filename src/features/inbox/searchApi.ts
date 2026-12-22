/** Server state for a search: what the mail server itself finds for the words
 * (Gmail's search, IMAP TEXT), as rows — imported first when Trove had never
 * pulled them — so the list can show them beside what it already held. */
import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { dataClient, unwrap } from '../../lib/dataClient';
import { ARCHIVE_KEY, folderKey, INBOX_KEY, searchKey } from './cacheKeys';
import { searchScope, worthAsking } from './searchScope';
import type { InboxMessage } from './triage';
import { useDebounced } from './useDebounced';
import type { InboxMode } from './useInbox';
import { settle } from './writeLedger';

/** How long the typing must pause before the server is asked. */
const PAUSE_MS = 400;

export async function searchMail(query: string, mailboxId: string | null): Promise<InboxMessage[]> {
  // A custom query takes no selection set: the rows come whole (a body a
  // row still carries rides along; new rows carry none).
  const res = await dataClient.queries.searchMail({ query, mailboxId: mailboxId ?? undefined });
  const rows = (unwrap(res) ?? []).filter((r): r is NonNullable<typeof r> => r !== null);
  return settle(
    rows.map((r) => ({ ...r, body: r.body ?? '', bodyHtml: r.bodyHtml ?? null }) as InboxMessage),
  );
}

/** A found row joins the list cache where it belongs (inbox, archive, or its
 * folder) when that list is loaded and lacks it, so a Keep or an Archive on it
 * patches a cache that holds it — and the row stays once the search is cleared. */
export function mergeHits(qc: QueryClient, rows: InboxMessage[]) {
  const homeOf = (m: InboxMessage) =>
    m.archivedAt ? ARCHIVE_KEY : m.folder ? folderKey(m.mailboxId, m.folder) : INBOX_KEY;
  for (const m of rows) {
    const key = homeOf(m);
    const list = qc.getQueryData<InboxMessage[]>(key);
    if (list && !list.some((x) => x.id === m.id))
      qc.setQueryData<InboxMessage[]>(key, [...list, m]);
  }
}

/** The server's answer for the words on screen, once the typing pauses. */
export function useServerSearch(mode: InboxMode, query: string | null, scope: string | null) {
  const qc = useQueryClient();
  const q = useDebounced((query ?? '').trim(), PAUSE_MS);
  const ask = worthAsking(q);
  const result = useQuery({
    queryKey: searchKey(scope, q),
    queryFn: async () => {
      const rows = await searchMail(q, scope);
      mergeHits(qc, rows);
      return rows;
    },
    enabled: ask,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  // A field cleared shows no hits at once, not 400 ms later.
  const live = worthAsking(query);
  return {
    hits: ask && live ? (result.data ?? []) : [],
    /** The server has been asked and has not answered yet. */
    searching: ask && live && result.isPending,
    failed: ask && live && result.isError,
    /** The words being searched now differ from what the server was last asked. */
    settling: live && (query ?? '').trim() !== q,
    mode,
  };
}

export { searchScope };
