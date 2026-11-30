/** Server state for KnownSender: the addresses the user has written to. */
import { useQuery } from '@tanstack/react-query';
import { dataClient, unwrap } from '../../lib/dataClient';

export const KNOWN_SENDERS_KEY = ['knownSenders'] as const;

export async function listKnownAddresses(): Promise<Set<string>> {
  const out = new Set<string>();
  let nextToken: string | null | undefined;
  do {
    const res = await dataClient.models.KnownSender.list({
      limit: 1000,
      nextToken: nextToken ?? undefined,
    });
    for (const s of unwrap(res)) out.add(s.address.toLowerCase());
    nextToken = res.nextToken;
  } while (nextToken);
  return out;
}

/** Lower-cased set of known addresses; empty until loaded (badges fill in). */
export function useKnownAddresses(): Set<string> {
  const q = useQuery({ queryKey: KNOWN_SENDERS_KEY, queryFn: listKnownAddresses });
  return q.data ?? new Set<string>();
}
