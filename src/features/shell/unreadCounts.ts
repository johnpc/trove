export interface UnreadCounts {
  total: number;
  byMailbox: Record<string, number>;
}

/** Unread per mailbox from the inbox list (what the cyan bar marks). */
export function unreadCounts(list: { mailboxId: string; read?: boolean | null }[]): UnreadCounts {
  const byMailbox: Record<string, number> = {};
  let total = 0;
  for (const m of list) {
    if (m.read) continue;
    total += 1;
    byMailbox[m.mailboxId] = (byMailbox[m.mailboxId] ?? 0) + 1;
  }
  return { total, byMailbox };
}
