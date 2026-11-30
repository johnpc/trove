/** Server state for the inbox: the one list query + optimistic list mutations.
 * Every write is a triage EVENT; the message machine turns it into both the
 * cache patch and the fields sent to AppSync, so the two can never disagree. */
import { useQuery } from '@tanstack/react-query';
import { dataClient, unwrap } from '../../lib/dataClient';
import type { TriagePatch } from '../../state/message';
import { sortByReceived, type InboxMessage } from './triage';
import { inInbox, settle } from './writeLedger';

import { INBOX_KEY } from './cacheKeys';

export { INBOX_KEY } from './cacheKeys';

/** The only filter shapes the client issues; the fake backend mirrors them. */
export interface ListFilter {
  archivedAt?: { attributeExists: boolean };
  folder?: { attributeExists: boolean } | { eq: string };
  mailboxId?: { eq: string };
}

export async function listWhere(filter: ListFilter): Promise<InboxMessage[]> {
  const out: InboxMessage[] = [];
  let nextToken: string | null | undefined;
  do {
    const res = await dataClient.models.Message.list({
      filter,
      limit: 500,
      nextToken: nextToken ?? undefined,
    });
    out.push(...unwrap(res));
    nextToken = res.nextToken;
  } while (nextToken);
  // Our un-echoed decisions ride over whatever this read answered.
  return sortByReceived(settle(out));
}

/** Every message in the inbox proper (not archived, not filed), newest first. */
export const listInbox = async () =>
  (await listWhere({ archivedAt: { attributeExists: false }, folder: { attributeExists: false } }))
    // A row we have archived or filed is out of the inbox even if the read
    // that answered started before our write landed.
    .filter(inInbox);

export async function patchMessage(id: string, patch: TriagePatch): Promise<void> {
  unwrap(await dataClient.models.Message.update({ id, ...patch }));
}

export function useInboxMessages() {
  // New mail lands server-side every couple of minutes; poll slowly to show it.
  return useQuery({ queryKey: INBOX_KEY, queryFn: listInbox, refetchInterval: 60_000 });
}

export { useArchiveMessages, useRestoreMessages } from './archiveMutations';
