import { bareAddress, entriesIn } from './addressLine';

/** The line that says why Send is off; Send points at it with aria-describedby. */
export const PROBLEM_ID = 'compose-problem';

import type { Draft } from './composeDraft';
import { decodeFiles, filesProblem } from './outgoingFiles';

/** One address of the `local@domain.tld` shape; the server checks the same. */
const ADDRESS = /^[^\s@<>",;:\\]+@[^\s@<>",;:\\]+\.[A-Za-z0-9-]{2,}$/;

/** Every typed entry, bare — including ones with no @, so they can be named as wrong. */
const addressesOf = (line: string) => entriesIn(line).map(bareAddress);

/** Why the draft cannot be sent yet, in the user's words; null when it can. */
export function draftProblem(d: Draft): string | null {
  if (!d.mailboxId) return 'Choose a mailbox to send from.';
  const addresses = addressesOf(d.to);
  if (addresses.length === 0) return 'Add at least one recipient.';
  const bad = [...addresses, ...addressesOf(d.cc)].find((a) => !ADDRESS.test(a));
  if (bad) return `That address does not look right: ${bad}`;
  if (!d.subject.trim() && !d.body.trim()) return 'Write a subject or a message.';
  return filesProblem(decodeFiles(d.attachments));
}
