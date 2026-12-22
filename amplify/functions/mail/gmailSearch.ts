import { idsOf, type Call } from './gmail';
import { toIncoming } from './gmailMessage';
import type { GmailMessage, ListResponse } from './gmailTypes';
import type { MessagePlace } from './places';
import type { Hit } from './searchHits';
import { gmailQuery } from './searchWords';

/** Gmail's system labels: none of them is a folder a message is filed under. A
 * user's own labels are `Label_<n>` ids. */
const SYSTEM = /^(INBOX|SENT|DRAFT|SPAM|TRASH|UNREAD|STARRED|IMPORTANT|CHAT|CATEGORY_.*)$/;

/** Where Gmail has a message: in the inbox, under one of the user's labels,
 * in Sent (what you wrote), else only in All Mail — archived. */
export function gmailPlace(labelIds: readonly string[] | undefined): MessagePlace {
  const labels = labelIds ?? [];
  if (labels.includes('INBOX')) return { archived: false, folder: null };
  const own = labels.find((l) => !SYSTEM.test(l));
  if (own) return { archived: false, folder: own };
  if (labels.includes('SENT')) return { archived: false, folder: 'SENT' };
  return { archived: true, folder: null };
}

/** Gmail's own search (it reads bodies too), newest first, `max` at most. Each
 * hit loads the full message on demand. */
export async function gmailHits(call: Call, words: string[], max: number): Promise<Hit[]> {
  const q = encodeURIComponent(gmailQuery(words));
  const page = await call<ListResponse>(`/messages?q=${q}&maxResults=${max}`);
  return idsOf(page).map((id) => ({
    externalId: id,
    load: async () => {
      const m = await call<GmailMessage>(`/messages/${id}?format=full`);
      return { message: toIncoming(m), place: gmailPlace(m.labelIds) };
    },
  }));
}
