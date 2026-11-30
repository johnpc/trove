/** Helpers over a To/Cc header line: "Ann <ann@x.io>, bob@y.io". */
import type { InboxMessage } from '../inbox/triage';

/** Split on commas outside quotes; entries without an address are dropped. */
const addressesIn = (line: string): string[] =>
  line
    .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
    .map((p) => p.trim())
    .filter((p) => p.includes('@'));

/** The bare address of one entry. */
const bareAddress = (entry: string) =>
  (entry.match(/<([^>]+)>/)?.[1] ?? entry).replace(/^<|>$/g, '').toLowerCase();

/** "Ann, bob@y.io": display names where there are any, addresses otherwise. */
export const namesOn = (line: string) =>
  addressesIn(line)
    .map((p) => p.match(/^"?([^"<]*?)"?\s*<[^>]+>$/)?.[1]?.trim() || bareAddress(p))
    .join(', ');

/** Everyone on the original's To and Cc lines except the sender and ourselves. */
export function othersOn(m: InboxMessage, self: string): string[] {
  const skip = new Set([m.fromAddress.toLowerCase(), self.toLowerCase()]);
  return addressesIn(`${m.to ?? ''}, ${m.cc ?? ''}`).filter((a) => !skip.has(bareAddress(a)));
}
