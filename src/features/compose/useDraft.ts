import { useCallback, useMemo, useState } from 'react';
import type { InboxMessage } from '../inbox/triage';
import { draftFor, type Draft } from './composeDraft';
import { draftKey, forgetEdits, recallEdits, rememberEdits } from './draftEdits';
import { saveDraft } from './draftStore';

/** Something typed that the seed did not already say: worth a "keep this draft?" */
const differs = (seed: Draft, edits: Partial<Draft>) =>
  (Object.keys(edits) as (keyof Draft)[]).some((k) => edits[k] !== seed[k]);

/** The draft on screen = the seed the URL and quoted message imply + what the
 * user has typed since. Deriving it (instead of copying the seed into state)
 * means a late mailbox list or quoted message fills in without an effect, and
 * the user's edits always win. Null until the quoted message is known. */
export function useDraft(
  search: string,
  quoted: InboxMessage | undefined,
  done: boolean,
  defaultMailboxId: string,
  selves: readonly string[] = [],
) {
  // Edits outlive this hook (page ↔ pane remounts) under the draft's key.
  const key = draftKey(search);
  const [edits, setEdits] = useState<Partial<Draft>>(() => recallEdits(key));
  const seed = useMemo<Draft | null>(
    () => (done ? draftFor(search, quoted, defaultMailboxId, selves) : null),
    [done, search, quoted, defaultMailboxId, selves],
  );
  const draft = useMemo<Draft | null>(() => (seed ? { ...seed, ...edits } : null), [seed, edits]);
  const set = useCallback(
    <K extends keyof Draft>(field: K, value: Draft[K]) =>
      setEdits((e) => {
        const next = { ...e, [field]: value };
        rememberEdits(key, next);
        // Saved as it is typed (Mail's Drafts), whole, so it reopens as it was.
        if (seed) saveDraft(key, search, { ...seed, ...next });
        return next;
      }),
    [key, seed, search],
  );
  /** Sent or discarded: nothing to pick up later. */
  const forget = useCallback(() => forgetEdits(key), [key]);
  const dirty = !!seed && differs(seed, edits);
  return { draft, set, dirty, forget };
}
