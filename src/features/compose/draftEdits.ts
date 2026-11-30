/** What the writer has typed into a draft, kept for the session by the draft's
 * identity (its URL params), so the compose PAGE and the compose PANE — which
 * swap as a tablet rotates past 1024px — pick up the same half-written message.
 * In memory only: nothing typed ever leaves the device, and a relaunch starts
 * clean. Cleared when the draft is sent or discarded. */
import type { Draft } from './composeDraft';

const DRAFT_PARAMS = ['mode', 'quote', 'to', 'subject'];
const edits = new Map<string, Partial<Draft>>();

/** One draft = one combination of the params that seed it. */
export function draftKey(search: string): string {
  const q = new URLSearchParams(search);
  return DRAFT_PARAMS.map((k) => `${k}=${q.get(k) ?? ''}`).join('&');
}

export const recallEdits = (key: string): Partial<Draft> => edits.get(key) ?? {};
export const rememberEdits = (key: string, e: Partial<Draft>) => void edits.set(key, e);
export const forgetEdits = (key: string) => void edits.delete(key);
