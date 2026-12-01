import { useMutation, useQueryClient } from '@tanstack/react-query';
import { dataClient, unwrap, type MailboxRecord } from '../../lib/dataClient';
import { ARCHIVE_KEY, FOLDERS_KEY, INBOX_KEY } from '../inbox/cacheKeys';
import { MAILBOXES_KEY } from '../settings/mailboxApi';

export interface ImapInput {
  host: string;
  port: number;
  username: string;
  password: string;
  displayName: string;
}

/** Finish a Gmail connect with the code Google sent back. */
export async function connectGmail(code: string, redirectUri: string): Promise<MailboxRecord> {
  const mb = unwrap(await dataClient.mutations.connectGmail({ code, redirectUri }));
  if (!mb) throw new Error('Gmail connect returned no mailbox.');
  return mb;
}

export async function connectImap(input: ImapInput): Promise<MailboxRecord> {
  const mb = unwrap(await dataClient.mutations.connectImap(input));
  if (!mb) throw new Error('IMAP connect returned no mailbox.');
  return mb;
}

/** Adds a freshly connected mailbox to the cached list (no refetch). */
export function useAddMailbox() {
  const qc = useQueryClient();
  return (mb: MailboxRecord) =>
    qc.setQueryData<MailboxRecord[]>(MAILBOXES_KEY, (list) =>
      [...(list ?? []).filter((x) => x.id !== mb.id), mb].sort((a, b) =>
        a.displayName.localeCompare(b.displayName),
      ),
    );
}

/** Disconnect a mailbox. Its rows leave the caches at once; the server takes
 * the mail, folders and credentials with it. */
export function useRemoveMailbox() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (mailboxId: string) => {
      unwrap(await dataClient.mutations.removeMailbox({ mailboxId }));
      return mailboxId;
    },
    onSuccess: (mailboxId) => {
      qc.setQueryData<MailboxRecord[]>(MAILBOXES_KEY, (list) =>
        (list ?? []).filter((x) => x.id !== mailboxId),
      );
      const drop = (list: { mailboxId: string }[] | undefined) =>
        (list ?? []).filter((m) => m.mailboxId !== mailboxId);
      qc.setQueryData<{ mailboxId: string }[]>(INBOX_KEY, drop);
      qc.setQueryData<{ mailboxId: string }[]>(ARCHIVE_KEY, drop);
      qc.setQueryData<{ mailboxId: string }[]>(FOLDERS_KEY, drop);
    },
  });
}

export function useConnectImap() {
  const add = useAddMailbox();
  return useMutation({ mutationFn: connectImap, onSuccess: add });
}
