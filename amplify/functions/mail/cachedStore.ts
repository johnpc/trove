import type { FolderRow } from './places';
import type { Store } from './storeTypes';
import type { MessageRow } from './types';

/** Writes that change what `listMessages` would answer. */
const ROW_WRITES = [
  'createMessage',
  'markRemote',
  'markRemoteRead',
  'setRead',
  'markRemoteFolder',
  'mergeInto',
  'deleteMessages',
  'setAttachments',
] as const;
/** Writes that change what `folderRows` would answer. */
const FOLDER_WRITES = ['updateFolderCursor', 'touchFolder'] as const;
/** Dropping a folder sends its messages home: both answers go stale. */
const BOTH_WRITES = ['unfile', 'replaceFolders'] as const;

type Write = (typeof ROW_WRITES | typeof FOLDER_WRITES | typeof BOTH_WRITES)[number];

/** The named writes as they are, each calling `forget` first (a write that
 * fails half-way has still changed the table). */
function forgetting<K extends Write>(store: Store, names: readonly K[], forget: () => void) {
  const out: Partial<Pick<Store, K>> = {};
  for (const name of names) {
    const write = store[name] as (...args: never[]) => Promise<never>;
    out[name] = ((...args: never[]) => {
      forget();
      return write(...args);
    }) as never as Store[K];
  }
  return out as Pick<Store, K>;
}

const externalIdsOf = (rows: MessageRow[]) =>
  new Set(rows.map((r) => r.externalId).filter((x): x is string => Boolean(x)));

/** One sync pass asks for the mailbox's rows five times over (dedupe, the
 * inbox pull, the folder pull, the push, the attachment backfill) and for its
 * folders twice. Each ask was a fresh table read — a couple of thousand rows a
 * mailbox, every tick, for an answer that had not changed — and the reads were
 * most of what the sync cost. This remembers each answer for the pass and
 * forgets it the moment anything of its kind is written, so no step ever sees
 * a row older than its own writes. */
export function cachedStore(store: Store): Store {
  let rows: Promise<MessageRow[]> | null = null;
  let folders: Promise<FolderRow[]> | null = null;
  const forgetRows = () => void (rows = null);
  const forgetFolders = () => void (folders = null);
  const messagesOf = (mailboxId: string) => (rows ??= store.listMessages(mailboxId));
  return {
    ...store,
    ...forgetting(store, ROW_WRITES, forgetRows),
    ...forgetting(store, FOLDER_WRITES, forgetFolders),
    ...forgetting(store, BOTH_WRITES, () => {
      forgetRows();
      forgetFolders();
    }),
    listMessages: messagesOf,
    existingExternalIds: async (mailboxId) => externalIdsOf(await messagesOf(mailboxId)),
    folderRows: (mailboxId) => (folders ??= store.folderRows(mailboxId)),
    // Bodies live off the rows the sync reads; only a move that happened changes anything.
    splitBodies: async (mailboxId, limit) => {
      const moved = await store.splitBodies(mailboxId, limit);
      if (moved) forgetRows();
      return moved;
    },
  };
}
