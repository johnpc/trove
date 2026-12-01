import { useSyncExternalStore } from 'react';
import { listSaved, onDrafts, type SavedDraft } from './draftStore';

let snapshot: SavedDraft[] | null = null;
const read = () => (snapshot ??= listSaved());
const subscribe = (cb: () => void) => {
  // Drafts saved while no list was listening are picked up on the next mount.
  snapshot = null;
  return onDrafts(() => {
    snapshot = null;
    cb();
  });
};

/** The saved drafts, live: the list and its counts re-render as drafts are
 * typed, sent and deleted. */
export function useSavedDrafts(): SavedDraft[] {
  return useSyncExternalStore(subscribe, read, read);
}
