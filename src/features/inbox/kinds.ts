import type { InboxMessage } from './triage';

/** What the phone's filter button narrows the list to. */
export type Kind = 'all' | 'unread' | 'kept' | 'seen';
export const KINDS: Record<Kind, string> = {
  all: 'All',
  unread: 'Unread',
  kept: 'Kept',
  seen: 'Seen',
};

export const asKind = (v: string | null): Kind => (v && v in KINDS ? (v as Kind) : 'all');

/** What a segment change means: Ionic hands over its value loosely typed, and a
 * value we do not know reads as "all". */
export const pickedKind = (value: string | number | null | undefined): Kind =>
  asKind(value == null ? 'all' : String(value));

/** The rows a kind keeps. "Seen" is this session's, like the sweep's. */
export function ofKind(list: InboxMessage[], kind: Kind, seen: ReadonlySet<string>) {
  switch (kind) {
    case 'unread':
      return list.filter((m) => !m.read);
    case 'kept':
      return list.filter((m) => m.kept);
    case 'seen':
      return list.filter((m) => seen.has(m.id) && !m.kept);
    default:
      return list;
  }
}
