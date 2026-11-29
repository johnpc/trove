/** The life of one email in Trove. `fresh` → `read` happens by dwelling on screen
 * or opening it; `kept` is the explicit mark; `archived` is what the sweep does.
 * One transition serves both the optimistic cache and the server write. */
import type { MessageRecord } from '../lib/dataClient';

export type MessageStatus = 'fresh' | 'read' | 'kept' | 'archived';

export type TriageEvent =
  | { type: 'SEEN' }
  | { type: 'KEEP' }
  | { type: 'UNKEEP' }
  | { type: 'ARCHIVE'; at: string }
  | { type: 'RESTORE' };

/** Fields a triage event writes — the same object feeds the cache and the API. */
export interface TriagePatch {
  seen?: boolean;
  kept?: boolean;
  archivedAt?: string | null;
}

export function messageStatus(m: MessageRecord): MessageStatus {
  if (m.archivedAt) return 'archived';
  if (m.kept) return 'kept';
  if (m.seen) return 'read';
  return 'fresh';
}

export function triagePatch(event: TriageEvent): TriagePatch {
  switch (event.type) {
    case 'SEEN':
      return { seen: true };
    case 'KEEP':
      return { kept: true };
    case 'UNKEEP':
      return { kept: false };
    case 'ARCHIVE':
      return { archivedAt: event.at };
    case 'RESTORE':
      // Undo means "I was not done with these": they come back fresh, so the
      // very next sweep cannot take them again by muscle memory.
      return { archivedAt: null, seen: false };
  }
}

export function triageTransition(m: MessageRecord, event: TriageEvent): MessageRecord {
  return { ...m, ...triagePatch(event) };
}

/** What one swipe of the handle takes: everything read, nothing kept or gone. */
export const isSwept = (m: MessageRecord): boolean => messageStatus(m) === 'read';
