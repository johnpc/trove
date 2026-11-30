import { useMutation, useQueryClient } from '@tanstack/react-query';
import { dataClient, unwrap, type MailboxRecord } from '../../lib/dataClient';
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

export function useConnectImap() {
  const add = useAddMailbox();
  return useMutation({ mutationFn: connectImap, onSuccess: add });
}
