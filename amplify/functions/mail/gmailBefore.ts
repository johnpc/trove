import type { Call } from './gmail';
import type { ListResponse } from './gmailTypes';

/** Gmail's search takes `before:` as epoch SECONDS; the cutoff is exclusive. */
const epoch = (iso: string) => Math.floor(Date.parse(iso) / 1000);

/** Every INBOX message id received before the cutoff — the provider's own
 * answer, not the few rows Trove happens to hold. Pages until done. */
export async function inboxIdsBefore(call: Call, cutoffIso: string): Promise<string[]> {
  const ids: string[] = [];
  let pageToken: string | undefined;
  do {
    const q = `in:inbox before:${epoch(cutoffIso)}`;
    const page = await call<ListResponse & { nextPageToken?: string }>(
      `/messages?labelIds=INBOX&q=${encodeURIComponent(q)}&maxResults=500` +
        (pageToken ? `&pageToken=${pageToken}` : ''),
    );
    ids.push(...(page.messages ?? []).map((m) => m.id));
    pageToken = page.nextPageToken;
  } while (pageToken);
  return ids;
}

/** batchModify takes up to a thousand ids in one call: a clean-up of a few
 * thousand finishes in seconds instead of one request per message. */
const BATCH = 1000;
export async function batchArchive(call: Call, ids: string[]): Promise<void> {
  for (let i = 0; i < ids.length; i += BATCH) {
    await call('/messages/batchModify', {
      method: 'POST',
      body: JSON.stringify({ ids: ids.slice(i, i + BATCH), removeLabelIds: ['INBOX'] }),
    });
  }
}
