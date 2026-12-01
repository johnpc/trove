/** Which mailboxes have their folder list folded away on the Mailboxes screen.
 * The person's own arrangement of their screen, so it is remembered on this
 * device (localStorage) and survives a relaunch. Folded is the exception: a
 * mailbox nobody has touched shows its folders, as it always did. */
const KEY = 'trove.collapsedMailboxes';

export const isCollapsed = (folded: ReadonlySet<string>, mailboxId: string) =>
  folded.has(mailboxId);

/** Fold a mailbox away, or open it again. */
export function toggleCollapsed(folded: ReadonlySet<string>, mailboxId: string): Set<string> {
  const next = new Set(folded);
  if (!next.delete(mailboxId)) next.add(mailboxId);
  return next;
}

export function recallCollapsed(): Set<string> {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[] | null;
    return new Set(Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

export function rememberCollapsed(folded: ReadonlySet<string>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify([...folded]));
  } catch {
    /* storage can be full or forbidden; the cost is a screen that forgets */
  }
}
