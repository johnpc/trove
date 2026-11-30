import { useQuery } from '@tanstack/react-query';
import { dataClient, unwrap, type MailboxRecord } from '../../lib/dataClient';

export const MAILBOXES_KEY = ['mailboxes'] as const;

export async function listMailboxes(): Promise<MailboxRecord[]> {
  const rows = unwrap(await dataClient.models.Mailbox.list({ limit: 100 }));
  return [...rows].sort((a, b) => a.displayName.localeCompare(b.displayName));
}

/** The user's connected mailboxes, alphabetical. */
export function useMailboxes() {
  // Sync status changes server-side; a slow poll keeps the list honest.
  return useQuery({ queryKey: MAILBOXES_KEY, queryFn: listMailboxes, refetchInterval: 30_000 });
}
