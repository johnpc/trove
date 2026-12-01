import type { SavedDraft } from './draftStore';

/** What a Drafts row says about a draft: who it is to, its subject, and the
 * first line the writer typed — never the quoted message under it. */
export function draftRow(d: SavedDraft) {
  const to = d.draft.to.trim();
  const typed = d.draft.body
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l && !l.startsWith('>') && !/^On .* wrote:$/.test(l));
  return {
    to: to ? `To: ${to}` : 'No recipient',
    subject: d.draft.subject.trim() || '(no subject)',
    /* Always a third line: a draft with nothing typed yet used to come back
       16px shorter than its neighbours, and a list whose rows change height
       by content reads as broken rather than as empty. */
    preview: typed ?? 'Nothing written yet',
  };
}

/** The foot of the Drafts list: how many are waiting. */
export const draftCount = (n: number): string => `${n} draft${n === 1 ? '' : 's'}`;
