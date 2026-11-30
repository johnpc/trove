import { useMutation, useQueryClient } from '@tanstack/react-query';
import { dataClient, unwrap } from '../../lib/dataClient';
import { ARCHIVE_KEY } from '../inbox/archiveApi';
import { INBOX_KEY } from '../inbox/inboxApi';
import { sortByReceived, type InboxMessage } from '../inbox/triage';
import { splitByNuke } from './nukeRange';

export interface NukeResult {
  /** Ids the server archived. */
  ids: string[];
  /** The rows as they were, for Undo. */
  rows: InboxMessage[];
}

/** Ask the backend to archive everything in one mailbox before a cutoff. */
async function nukeMailbox(mailboxId: string, before: string): Promise<string[]> {
  const ids = unwrap(await dataClient.mutations.nukeMailbox({ mailboxId, before })) ?? [];
  return ids.filter((id): id is string => typeof id === 'string');
}

/** Optimistic: the affected rows leave the inbox cache and join the archive
 * cache at press time. A failure may be partial (the server archives in
 * chunks), so instead of guessing, both lists are fetched again. */
export function useNukeMailbox() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ mailboxId, before }: { mailboxId: string; before: string }) => {
      const ids = await nukeMailbox(mailboxId, before);
      // onMutate has already moved the rows into the archive cache; those are the Undo rows.
      const archived = new Set(ids);
      const rows = (qc.getQueryData<InboxMessage[]>(ARCHIVE_KEY) ?? []).filter((r) =>
        archived.has(r.id),
      );
      return { ids, rows } satisfies NukeResult;
    },
    onMutate: async ({ mailboxId, before }) => {
      await Promise.all([
        qc.cancelQueries({ queryKey: INBOX_KEY }),
        qc.cancelQueries({ queryKey: ARCHIVE_KEY }),
      ]);
      const inbox = qc.getQueryData<InboxMessage[]>(INBOX_KEY) ?? [];
      const split = splitByNuke(inbox, mailboxId, before, new Date().toISOString());
      qc.setQueryData<InboxMessage[]>(INBOX_KEY, split.left);
      qc.setQueryData<InboxMessage[]>(ARCHIVE_KEY, (list) =>
        sortByReceived([...(list ?? []), ...split.taken]),
      );
    },
    onError: () => {
      void qc.invalidateQueries({ queryKey: INBOX_KEY });
      void qc.invalidateQueries({ queryKey: ARCHIVE_KEY });
    },
  });
}
