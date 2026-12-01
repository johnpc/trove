import { useMemo } from 'react';
import { useArchivedMessages } from '../inbox/archiveApi';
import { foldersOf, useFolderMessages, useFolders } from '../inbox/folderApi';
import { useInboxMessages } from '../inbox/inboxApi';
import type { InboxMessage } from '../inbox/triage';
import { conversationOf } from './conversation';

/** The other messages of this one's conversation, from everywhere Trove holds
 * mail: the inbox, the archive, and the mailbox's Sent folder (a thread is
 * half one's own replies). Oldest first. */
export function useConversation(m: InboxMessage): InboxMessage[] {
  const inbox = useInboxMessages().data;
  const archived = useArchivedMessages(true).data;
  const sent = foldersOf(useFolders().data, m.mailboxId).find((f) => f.role === 'sent');
  const sentRows = useFolderMessages(m.mailboxId, sent?.externalId ?? '', !!sent).data;
  return useMemo(
    () => conversationOf(m, [...(inbox ?? []), ...(archived ?? []), ...(sentRows ?? [])]),
    [m, inbox, archived, sentRows],
  );
}
