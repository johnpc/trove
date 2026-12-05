/** Helpers over a To/Cc header line: "Ann <ann@x.io>, bob@y.io". One parser for
 * the draft, the recipients line and the problem check, so they never disagree. */
import type { InboxMessage } from '../inbox/triage';

type Depth = { quoted: boolean; angled: boolean };
/** Whether the scanner is inside a quoted name or an angle-bracketed address. */
function nextDepth(d: Depth, ch: string): Depth {
  if (ch === '"') return { ...d, quoted: !d.quoted };
  if (ch === '<') return { ...d, angled: true };
  if (ch === '>') return { ...d, angled: false };
  return d;
}

/** The entries of a To/Cc line: split on commas outside quotes and angle
 * brackets, and a bare name fragment ("Doe" in `Doe, John <j@d.com>`) rejoins
 * the entry it belongs to. Empty entries drop; what is left may still be odd. */
export function entriesIn(line: string): string[] {
  const parts: string[] = [];
  let buf = '';
  let depth: Depth = { quoted: false, angled: false };
  for (const ch of line) {
    depth = nextDepth(depth, ch);
    if (ch === ',' && !depth.quoted && !depth.angled) {
      parts.push(buf);
      buf = '';
      continue;
    }
    buf += ch;
  }
  parts.push(buf);
  const out: string[] = [];
  for (const raw of parts.map((p) => p.trim()).filter(Boolean)) {
    const prev = out[out.length - 1];
    if (prev !== undefined && !prev.includes('@') && raw.includes('<'))
      out[out.length - 1] = `${prev}, ${raw}`;
    else out.push(raw);
  }
  return out;
}

/** The entries that carry an address at all. */
const addressesIn = (line: string): string[] => entriesIn(line).filter((p) => p.includes('@'));

/** The bare address of one entry, lower-cased. */
export const bareAddress = (entry: string) =>
  (entry.match(/<([^>]+)>/)?.[1] ?? entry).replace(/^<|>$/g, '').trim().toLowerCase();

/** The display name of one entry, or its address; commas in a name would read
 * as two people on a summary line, so they go. */
const nameOf = (entry: string, selves: ReadonlySet<string>) => {
  if (selves.has(bareAddress(entry))) return 'me';
  const name = entry
    .match(/^"?([^"<]*?)"?\s*<[^>]+>$/)?.[1]
    ?.trim()
    .replace(/,/g, '');
  return name || bareAddress(entry);
};

/** Each person on a line as the details panel lists them: the name the sender
 * wrote (null when there is none), the bare address, and whether it is ours —
 * a Hide My Email alias included, when it is one of our addresses. */
export const peopleOn = (line: string, selves: readonly string[] = []) => {
  const ours = new Set(selves.map((s) => s.toLowerCase()));
  return addressesIn(line).map((entry) => {
    const address = bareAddress(entry);
    const name = entry.match(/^"?([^"<]*?)"?\s*<[^>]+>$/)?.[1]?.trim() || null;
    return {
      name: name && name.toLowerCase() !== address ? name : null,
      address,
      me: ours.has(address),
    };
  });
};

/** "me, Ann, bob@y.io": the people on a line, in words. */
export const namesOn = (line: string, selves: readonly string[] = []) =>
  addressesIn(line)
    .map((p) => nameOf(p, new Set(selves.map((s) => s.toLowerCase()))))
    .join(', ');

/** Everyone on the original's To and Cc lines except the sender and ourselves
 * (every address we own), each person once. */
export function othersOn(m: InboxMessage, selves: readonly string[]): string[] {
  const skip = new Set([m.fromAddress.toLowerCase(), ...selves.map((s) => s.toLowerCase())]);
  const seen = new Set<string>();
  return addressesIn(`${m.to ?? ''}, ${m.cc ?? ''}`).filter((a) => {
    const bare = bareAddress(a);
    if (skip.has(bare) || seen.has(bare)) return false;
    seen.add(bare);
    return true;
  });
}
