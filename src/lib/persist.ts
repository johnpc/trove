import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import type { Query } from '@tanstack/react-query';

/** What survives a relaunch: the lists and the small tables. Message bodies
 * (keyed `message`) are left out — large and a tap away — and so is anything
 * that is not plain JSON (the known-senders Set came back as `{}` and the list
 * crashed on `known.has`). */
const KEEP = new Set(['inbox', 'archive', 'folder', 'folders', 'mailboxes']);

const STORAGE_KEY = 'trove.cache';

/** A launch paints the mail it last knew, then refetches — instead of a blank
 * list while Cognito wakes and the first read answers. */
const persister = createSyncStoragePersister({
  storage: typeof localStorage === 'undefined' ? null : localStorage,
  key: STORAGE_KEY,
  // Writes are frequent (every optimistic patch); one write a second is plenty.
  throttleTime: 1000,
});

export const persistOptions = {
  persister,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  // Bump when the shape of a cached record changes incompatibly.
  buster: 'v2',
  dehydrateOptions: {
    shouldDehydrateQuery: (q: Query) =>
      q.state.status === 'success' && KEEP.has(String(q.queryKey[0])),
  },
};

/** Another person's mail must not greet the next sign-in. */
export const forgetCache = () => void persister.removeClient();
