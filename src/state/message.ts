/** The life of one email in Trove. `fresh` → `seen` happens by dwelling on
 * screen or opening it (a client-side, per-session fact — see `seen.ts`);
 * `kept` is the explicit mark; `archived` is what the sweep does. The server
 * events (KEEP / UNKEEP / READ / ARCHIVE / RESTORE) feed both the optimistic
 * cache and the API write with one patch. */
import type { MessageRecord } from '../lib/dataClient';

export type MessageStatus = 'fresh' | 'seen' | 'kept' | 'filed' | 'archived';

export type TriageEvent =
  | { type: 'KEEP' }
  | { type: 'UNKEEP' }
  | { type: 'READ' }
  | { type: 'UNREAD' }
  | { type: 'ARCHIVE'; at: string }
  | { type: 'RESTORE' }
  /** File under a folder (a Folder.externalId), or back to the inbox with null. */
  | { type: 'MOVE'; folder: string | null };

/** Fields a triage event writes — the same object feeds the cache and the API. */
export interface TriagePatch {
  kept?: boolean;
  read?: boolean;
  archivedAt?: string | null;
  folder?: string | null;
}

/** One status per message: archived > filed > kept > seen (this session) > fresh. */
export function messageStatus(m: MessageRecord, seen: boolean): MessageStatus {
  if (m.archivedAt) return 'archived';
  if (m.folder) return 'filed';
  if (m.kept) return 'kept';
  if (seen) return 'seen';
  return 'fresh';
}

export function triagePatch(event: TriageEvent): TriagePatch {
  switch (event.type) {
    case 'KEEP':
      return { kept: true };
    case 'UNKEEP':
      return { kept: false };
    case 'READ':
      return { read: true };
    case 'UNREAD':
      return { read: false };
    case 'ARCHIVE':
      return { archivedAt: event.at };
    case 'RESTORE':
      return { archivedAt: null };
    case 'MOVE':
      // A filed message is not archived: the folder is where it lives now.
      return { folder: event.folder, archivedAt: null };
  }
}

export function triageTransition(m: MessageRecord, event: TriageEvent): MessageRecord {
  return { ...m, ...triagePatch(event) };
}

/** What one swipe of the handle takes: everything seen, nothing kept or gone. */
export const isSwept = (m: MessageRecord, seen: boolean): boolean =>
  messageStatus(m, seen) === 'seen';
