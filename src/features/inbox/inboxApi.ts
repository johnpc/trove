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

/** Everything a row needs; never the bodies. A body can run to 150 KB and the
 * list had been pulling every one of them (the launch "takes a while" the owner
 * felt). The message page fetches its own body by id. */
const ROW_FIELDS = [
  'id',
  'mailboxId',
  'owner',
  'fromName',
  'fromAddress',
  'subject',
  'snippet',
  'to',
  'cc',
  'receivedAt',
  'read',
  'kept',
  'archivedAt',
  'folder',
  'externalId',
  'remoteArchived',
  'remoteRead',
  'messageId',
  'threadId',
  'references',
  'unsubscribe',
  'unsubscribePost',
  'attachments',
  'createdAt',
  'updatedAt',
] as const;

export async function listWhere(filter: ListFilter): Promise<InboxMessage[]> {
  const out: InboxMessage[] = [];
  let nextToken: string | null | undefined;
  do {
    const res = await dataClient.models.Message.list({
      filter,
      limit: 500,
      nextToken: nextToken ?? undefined,
      selectionSet: ROW_FIELDS,
    });
    // A row carries no body (the empty string says so); one that came anyway stays.
    out.push(
      ...unwrap(res).map((r) => {
        const row = r as Partial<InboxMessage>;
        return { ...r, body: row.body ?? '', bodyHtml: row.bodyHtml ?? null } as InboxMessage;
      }),
    );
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
