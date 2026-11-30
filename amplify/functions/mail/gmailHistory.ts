/** What changed since a Gmail history cursor — and what to do when Gmail no
 * longer remembers that cursor (it forgets after about a week). */
import { FIRST_PULL, idsOf, type Call } from './gmail';
import { RateLimited, type HistoryResponse, type ListResponse } from './gmailTypes';

/** Message ids added to the label since the history cursor, every page. A
 * stale cursor (Gmail forgets history after about a week) pages the label back
 * to mail we already hold instead; a busy provider is reported, not papered over. */
export async function sinceHistory(
  call: Call,
  cursor: string,
  label: string,
  have: ReadonlySet<string>,
) {
  try {
    const ids = new Set<string>();
    let token: string | undefined;
    do {
      const page = `/history?startHistoryId=${cursor}&historyTypes=messageAdded&labelId=${label}&maxResults=500${token ? `&pageToken=${token}` : ''}`;
      const h = await call<HistoryResponse>(page);
      for (const x of h.history ?? []) for (const a of x.messagesAdded ?? []) ids.add(a.message.id);
      token = h.nextPageToken;
    } while (token);
    return [...ids];
  } catch (e) {
    if (e instanceof RateLimited) throw e;
    return backToKnown(call, label, have);
  }
}

/** Newest first, page by page, until a page holds mail we already have (or a
 * few pages in): what arrived while the cursor was stale, and nothing older. */
async function backToKnown(call: Call, label: string, have: ReadonlySet<string>, pages = 6) {
  const ids: string[] = [];
  let token: string | undefined;
  for (let i = 0; i < pages; i += 1) {
    const page = await call<ListResponse>(
      `/messages?labelIds=${label}&maxResults=${FIRST_PULL}${token ? `&pageToken=${token}` : ''}`,
    );
    const fresh = idsOf(page).filter((id) => !have.has(id));
    ids.push(...fresh);
    token = page.nextPageToken;
    if (fresh.length < idsOf(page).length || !token) break;
  }
  return ids;
}
