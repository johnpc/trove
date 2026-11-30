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
  self = '',
) {
  const [edits, setEdits] = useState<Partial<Draft>>({});
  const draft = useMemo<Draft | null>(
    () => (done ? { ...draftFor(search, quoted, defaultMailboxId, self), ...edits } : null),
    [done, search, quoted, defaultMailboxId, self, edits],
  );
  const set = useCallback(
    <K extends keyof Draft>(key: K, value: Draft[K]) => setEdits((e) => ({ ...e, [key]: value })),
    [],
  );
  return { draft, set };
}
