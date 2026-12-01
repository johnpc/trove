/** Drafts that outlive the screen: a dirty draft is written here as it is
 * typed, under its own id (the `draft` URL param), and read back when that
 * URL opens again — on this device, from localStorage; nothing typed leaves
 * it. Sent or deleted drafts are dropped. Mail keeps a Drafts mailbox; so do we. */
import type { Draft } from './composeDraft';

export interface SavedDraft {
  key: string;
  /** The compose URL's params, so the draft reopens exactly as it was seeded. */
  search: string;
  draft: Draft;
  savedAt: string;
}

const STORAGE_KEY = 'trove.drafts';
const listeners = new Set<() => void>();

function readAll(): Record<string, SavedDraft> {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<
      string,
      SavedDraft
    > | null;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}
function writeAll(all: Record<string, SavedDraft>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  for (const l of listeners) l();
}

/** Every saved draft, newest first. */
export const listSaved = (): SavedDraft[] =>
  Object.values(readAll()).sort((a, b) => b.savedAt.localeCompare(a.savedAt));

export const recallSaved = (key: string): SavedDraft | null => readAll()[key] ?? null;

export function saveDraft(key: string, search: string, draft: Draft, now = new Date()) {
  const all = readAll();
  // Stored without its "?": it is appended to "/compose?" when the draft reopens.
  all[key] = { key, search: search.replace(/^\?/, ''), draft, savedAt: now.toISOString() };
  writeAll(all);
}

export function dropDraft(key: string) {
  const all = readAll();
  if (!(key in all)) return;
  delete all[key];
  writeAll(all);
}

/** Hear every change (for the Drafts list and its counts). */
export function onDrafts(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** A fresh id for a draft that has none yet. */
export const newDraftId = () => Math.random().toString(36).slice(2, 10);
