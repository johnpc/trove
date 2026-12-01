/** The Archive view's server state: what the sweep took. (Bringing a row back
 * is `useTriageActions().restoreMany`, the same write Undo makes.) */
import { useQuery } from '@tanstack/react-query';
import { listWhere } from './inboxApi';

import { ARCHIVE_KEY } from './cacheKeys';

export { ARCHIVE_KEY } from './cacheKeys';

/** Everything archived, newest first — the place to find what a sweep took. */
export const listArchived = () => listWhere({ archivedAt: { attributeExists: true } });

/** The archive, fetched fresh each time the view opens (sweeps happen often). */
export function useArchivedMessages(enabled = true) {
  return useQuery({
    queryKey: ARCHIVE_KEY,
    queryFn: listArchived,
    enabled,
    refetchOnMount: 'always',
  });
}
