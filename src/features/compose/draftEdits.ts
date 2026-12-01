/** What the writer has typed into a draft, kept by the draft's identity (its
 * URL params, `draft=<id>` among them), so the compose PAGE and the compose
 * PANE — which swap as a tablet rotates past 1024px — pick up the same
 * half-written message. In memory first; what the session does not hold, the
 * saved-drafts store does (draftStore.ts). Cleared when sent or deleted. */
import type { Draft } from './composeDraft';
import { dropDraft, recallSaved } from './draftStore';

const DRAFT_PARAMS = ['draft', 'mode', 'quote', 'to', 'subject'];
const edits = new Map<string, Partial<Draft>>();

/** One draft = one combination of the params that seed it. */
export function draftKey(search: string): string {
  const q = new URLSearchParams(search);
  return DRAFT_PARAMS.map((k) => `${k}=${q.get(k) ?? ''}`).join('&');
}

export const recallEdits = (key: string): Partial<Draft> =>
  edits.get(key) ?? recallSaved(key)?.draft ?? {};
export const rememberEdits = (key: string, e: Partial<Draft>) => void edits.set(key, e);
export const forgetEdits = (key: string) => {
  edits.delete(key);
  dropDraft(key);
};
