import { useCallback, useMemo, useState } from 'react';
import type { InboxMessage } from '../inbox/triage';
import { draftFor, type Draft } from './composeDraft';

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
  const [edits, setEdits] = useState<Partial<Draft>>({});
  const seed = useMemo<Draft | null>(
    () => (done ? draftFor(search, quoted, defaultMailboxId, selves) : null),
    [done, search, quoted, defaultMailboxId, selves],
  );
  const draft = useMemo<Draft | null>(() => (seed ? { ...seed, ...edits } : null), [seed, edits]);
  const set = useCallback(
    <K extends keyof Draft>(key: K, value: Draft[K]) => setEdits((e) => ({ ...e, [key]: value })),
    [],
  );
  /** Something typed that the seed did not already say: worth a "discard?" */
  const dirty = !!seed && (Object.keys(edits) as (keyof Draft)[]).some((k) => edits[k] !== seed[k]);
  return { draft, set, dirty };
}
