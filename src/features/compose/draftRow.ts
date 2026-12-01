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
    preview: typed ?? '',
  };
}
