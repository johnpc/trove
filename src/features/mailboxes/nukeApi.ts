import { useMutation, useQueryClient } from '@tanstack/react-query';
import { dataClient, unwrap } from '../../lib/dataClient';
import { ARCHIVE_KEY } from '../inbox/archiveApi';
import { INBOX_KEY } from '../inbox/inboxApi';
import { sortByReceived, type InboxMessage } from '../inbox/triage';
import { splitByNuke } from './nukeRange';

/** Ask the backend to archive everything in one mailbox before a cutoff. */
async function nukeMailbox(mailboxId: string, before: string): Promise<number> {
  return unwrap(await dataClient.mutations.nukeMailbox({ mailboxId, before })) ?? 0;
}

/** Optimistic: the affected rows leave the inbox cache and join the archive
 * cache at press time; a failed call puts both back. */
export function useNukeMailbox() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ mailboxId, before }: { mailboxId: string; before: string }) =>
      nukeMailbox(mailboxId, before),
    onMutate: async ({ mailboxId, before }) => {
      await Promise.all([
        qc.cancelQueries({ queryKey: INBOX_KEY }),
        qc.cancelQueries({ queryKey: ARCHIVE_KEY }),
      ]);
      const prev = {
        inbox: qc.getQueryData<InboxMessage[]>(INBOX_KEY),
        archive: qc.getQueryData<InboxMessage[]>(ARCHIVE_KEY),
      };
      const split = splitByNuke(prev.inbox ?? [], mailboxId, before, new Date().toISOString());
      qc.setQueryData<InboxMessage[]>(INBOX_KEY, split.left);
      qc.setQueryData<InboxMessage[]>(ARCHIVE_KEY, (list) =>
        sortByReceived([...(list ?? []), ...split.taken]),
      );
      return prev;
    },
    onError: (_e, _v, prev) => {
      if (prev?.inbox) qc.setQueryData(INBOX_KEY, prev.inbox);
      if (prev?.archive) qc.setQueryData(ARCHIVE_KEY, prev.archive);
    },
  });
}
