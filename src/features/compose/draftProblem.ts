import type { Draft } from './composeDraft';

/** One address of the `local@domain.tld` shape; the server checks the same. */
const ADDRESS = /^[^\s@<>",;:\\]+@[^\s@<>",;:\\]+\.[A-Za-z0-9-]{2,}$/;

/** The To line split into addresses. A comma inside quotes or angle brackets
 * belongs to a display name ("Doe, John" <j@d.com>), not to the list — the
 * server's parser reads it that way too, so both ends accept the same line. */
function splitOnCommas(to: string): string[] {
  const parts: string[] = [];
  let buf = '';
  let depth = { quoted: false, angled: false };
  for (const ch of to) {
    depth = nextDepth(depth, ch);
    if (ch === ',' && !depth.quoted && !depth.angled) {
      parts.push(buf);
      buf = '';
      continue;
    }
    buf += ch;
  }
  parts.push(buf);
  return parts;
}

type Depth = { quoted: boolean; angled: boolean };
/** Whether the scanner is inside a quoted name or an angle-bracketed address. */
function nextDepth(d: Depth, ch: string): Depth {
  if (ch === '"') return { ...d, quoted: !d.quoted };
  if (ch === '<') return { ...d, angled: true };
  if (ch === '>') return { ...d, angled: false };
  return d;
}

const bareAddress = (part: string) => (part.match(/<([^>]+)>/)?.[1] ?? part).trim();

function addressesOf(to: string): string[] {
  return splitOnCommas(to).map(bareAddress).filter(Boolean);
}

/** Why the draft cannot be sent yet, in the user's words; null when it can. */
export function draftProblem(d: Draft): string | null {
  if (!d.mailboxId) return 'Choose a mailbox to send from.';
  const addresses = addressesOf(d.to);
  if (addresses.length === 0) return 'Add at least one recipient.';
  const bad = [...addresses, ...addressesOf(d.cc)].find((a) => !ADDRESS.test(a));
  if (bad) return `That address does not look right: ${bad}`;
  if (!d.subject.trim() && !d.body.trim()) return 'Write a subject or a message.';
  return null;
}
