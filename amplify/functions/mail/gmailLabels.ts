/** Gmail labels: the user's folders, and the read state of the whole inbox. */
import { idsOf, type Call } from './gmail';
import type { ListResponse } from './gmailTypes';
import type { Folder } from './types';

/** Every message id carrying all of `labels`, a couple of pages deep — 1000
 * ids, far more than Trove tracks per mailbox, and every page costs quota. */
async function idsWith(call: Call, labels: string[], pages = 2): Promise<Set<string>> {
  const out = new Set<string>();
  const q = labels.map((l) => `labelIds=${l}`).join('&');
  let token: string | undefined;
  for (let i = 0; i < pages; i += 1) {
    const page = await call<ListResponse>(
      `/messages?${q}&maxResults=500${token ? `&pageToken=${token}` : ''}`,
    );
    idsOf(page).forEach((id) => out.add(id));
    token = page.nextPageToken;
    if (!token) break;
  }
  return out;
}

/** What Gmail shows as read for everything in its inbox: two id lists, no bodies. */
export async function inboxReadOnce(call: Call): Promise<Map<string, boolean>> {
  const [inbox, unread] = await Promise.all([
    idsWith(call, ['INBOX']),
    idsWith(call, ['INBOX', 'UNREAD']),
  ]);
  return new Map([...inbox].map((id) => [id, !unread.has(id)]));
}

/** Sent first (the one system label that is a place you look), then the
 * user's own labels in Gmail's order; the other system labels are not folders. */
export async function labelsOnce(call: Call): Promise<Folder[]> {
  const res = await call<{ labels?: { id: string; name: string; type?: string }[] }>('/labels');
  const own = (res.labels ?? [])
    .filter((l) => l.type === 'user')
    .map((l) => ({ id: l.id, name: l.name }));
  return [{ id: 'SENT', name: 'Sent', role: 'sent' as const }, ...own];
}
