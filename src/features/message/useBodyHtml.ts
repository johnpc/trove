import { useQuery } from '@tanstack/react-query';
import { dataClient, unwrap } from '../../lib/dataClient';
import type { OpenMessage } from './messageApi';

/** An oversized message's HTML, from the link `messageHtmlUrl` parks it behind. */
async function fetchProviderHtml(messageId: string): Promise<string | null> {
  const url = unwrap(await dataClient.queries.messageHtmlUrl({ messageId }));
  if (!url) return null;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`The full message did not load (${res.status}).`);
  return res.text();
}

export interface BodyHtml {
  /** What to render as HTML; null means the text body. */
  html: string | null;
  /** A quiet line over the text while the full message is on its way, or after it failed. */
  note: string | null;
}

/** The HTML the reader renders. Usually it came with the message; one too large
 * to keep (an Informed Delivery digest's scans) is fetched from the provider on
 * open, the text body standing in meanwhile — and for good if it fails. */
export function useBodyHtml(m: OpenMessage): BodyHtml {
  const remote = !m.bodyHtml && !!m.htmlAtProvider;
  const q = useQuery({
    queryKey: ['providerHtml', m.id],
    queryFn: () => fetchProviderHtml(m.id),
    enabled: remote,
    staleTime: 50 * 60 * 1000,
    retry: 1,
  });
  if (!remote) return { html: m.bodyHtml ?? null, note: null };
  if (q.isSuccess) return { html: q.data, note: null };
  if (q.isError)
    return { html: null, note: 'Showing the text version: the full message did not load.' };
  return { html: null, note: 'Loading the full message…' };
}
