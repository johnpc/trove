import { parseAddressList } from './address';
import { header, toIncoming } from './gmailMessage';
import { inboxReadOnce, labelsOnce } from './gmailLabels';
import { json, type GmailMessage, type HistoryResponse, type ListResponse } from './gmailTypes';
import type { IncomingMessage, MailProvider, PullResult } from './types';

const API = 'https://gmail.googleapis.com/gmail/v1/users/me';
const FIRST_PULL = 50;
/** A label's first pull takes a smaller bite: each message costs a fetch, and
 * the provider's per-minute budget is shared with the inbox and the read pull. */
const FIRST_PULL_FOLDER = 10;

export type Call = <T>(path: string, init?: RequestInit) => Promise<T>;

/** One authenticated Gmail REST call. */
function caller(accessToken: string, fetchImpl: typeof fetch): Call {
  const headers = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' };
  return (path, init) => fetchImpl(`${API}${path}`, { ...init, headers }).then((r) => json(r));
}

export const idsOf = (list: ListResponse) => (list.messages ?? []).map((x) => x.id);

const recentIn = async (call: Call, label: string) => {
  const max = label === 'INBOX' ? FIRST_PULL : FIRST_PULL_FOLDER;
  return idsOf(await call<ListResponse>(`/messages?labelIds=${label}&maxResults=${max}`));
};

/** Message ids added to INBOX since the history cursor; a stale cursor (404)
 * falls back to the recent inbox, which the store dedupes. */
async function sinceHistory(call: Call, cursor: string, label = 'INBOX') {
  try {
    const path = `/history?startHistoryId=${cursor}&historyTypes=messageAdded&labelId=${label}&maxResults=200`;
    const h = await call<HistoryResponse>(path);
    const added = (h.history ?? []).flatMap((x) =>
      (x.messagesAdded ?? []).map((a) => a.message.id),
    );
    return [...new Set(added)];
  } catch {
    return recentIn(call, label);
  }
}

async function pullOnce(call: Call, cursor: string | null, label = 'INBOX'): Promise<PullResult> {
  const profile = await call<{ historyId: string }>('/profile');
  const ids = cursor ? await sinceHistory(call, cursor, label) : await recentIn(call, label);
  const messages: IncomingMessage[] = [];
  for (const id of ids)
    messages.push(toIncoming(await call<GmailMessage>(`/messages/${id}?format=full`)));
  return { messages, cursor: profile.historyId };
}

async function sentOnce(call: Call) {
  const ids = idsOf(await call<ListResponse>('/messages?labelIds=SENT&maxResults=100'));
  const out = new Map<string, string | null>();
  for (const id of ids) {
    const m = await call<GmailMessage>(
      `/messages/${id}?format=metadata&metadataHeaders=To&metadataHeaders=Cc`,
    );
    const people = [...parseAddressList(header(m, 'To')), ...parseAddressList(header(m, 'Cc'))];
    for (const a of people) if (!out.has(a.address)) out.set(a.address, a.name);
  }
  return [...out].map(([address, name]) => ({ address, name }));
}

/** Label changes, one message at a time. A message Gmail no longer has (404,
 * deleted there) counts as done: there is nothing left to mirror onto. */
async function modify(call: Call, ids: string[], add: string[], remove: string[]) {
  const body = JSON.stringify({ addLabelIds: add, removeLabelIds: remove });
  for (const id of ids) {
    try {
      await call(`/messages/${id}/modify`, { method: 'POST', body });
    } catch (e) {
      if (!(e instanceof Error && e.message.startsWith('Gmail 404'))) throw e;
    }
  }
}

/** Gmail as a MailProvider, over one access token. */
export function gmailProvider(accessToken: string, fetchImpl: typeof fetch = fetch): MailProvider {
  const call = caller(accessToken, fetchImpl);
  return {
    pullInbox: (cursor) => pullOnce(call, cursor),
    pullFolder: (folder, cursor) => pullOnce(call, cursor, folder),
    sentRecipients: () => sentOnce(call),
    archive: (ids) => modify(call, ids, [], ['INBOX']),
    restore: (ids) => modify(call, ids, ['INBOX'], []),
    markRead: (ids, read) => modify(call, ids, read ? [] : ['UNREAD'], read ? ['UNREAD'] : []),
    folders: () => labelsOnce(call),
    inboxReadStates: () => inboxReadOnce(call),
    move: (ids, from, to) => modify(call, ids, [to ?? 'INBOX'], [from ?? 'INBOX']),
  };
}
