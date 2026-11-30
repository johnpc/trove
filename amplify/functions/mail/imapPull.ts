import type { ImapSession } from './imapSession';
import { parseRaw } from './parseRaw';
import type { IncomingMessage, PullResult } from './types';

const FIRST_PULL = 50;

/** New INBOX mail above the cursor (or the recent tail on a first pull). */
export async function pullOnce(
  client: ImapSession,
  cursor: string | null,
  folder = 'INBOX',
): Promise<PullResult> {
  const box = await client.mailboxOpen(folder);
  const since = cursor ? Number(cursor) : 0;
  const firstRange = `${Math.max(1, box.exists - FIRST_PULL + 1)}:*`;
  const range = since > 0 ? `${since + 1}:*` : firstRange;
  const query = { uid: true, flags: true, source: true };
  const fetched = box.exists === 0 ? [] : await client.fetchAll(range, query, { uid: since > 0 });
  const fresh = fetched.filter((f) => f.uid > since && f.source);
  const messages: IncomingMessage[] = [];
  for (const f of fresh) messages.push(await parseRaw(f.uid, f.source as Buffer, f.flags));
  const top = Math.max(since, ...fetched.map((f) => f.uid));
  return { messages, cursor: String(top) };
}
