import { useLocation } from 'react-router-dom';
import { useWideLayout } from '../shell/useWideLayout';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { composeOnPage } from './composeInPane';
import { draftKey } from './draftEdits';
import { useSavedDrafts } from './useSavedDrafts';

/** Where a draft row leads. The stored search is whatever URL the draft was
 * last written at — which on a wide screen already carries `compose=1`, so it
 * is set rather than appended; `?compose=1&compose=1` reached the pane twice
 * over and read back as a different draft identity. The list's own params are
 * not the draft's and do not travel. */
function draftHref(draftSearch: string, wide: boolean): string {
  const q = new URLSearchParams(draftSearch);
  q.delete('compose');
  if (!wide) return `/compose?${q.toString()}`;
  q.set('compose', '1');
  return `/drafts?${q.toString()}`;
}

/** Everything the Drafts screen knows. A wide screen keeps the list and opens
 * the draft in the pane beside it — the same place a reply opens from the
 * inbox, so writing never costs the reader the list they were in. A phone has
 * no pane, so a row is a page. */
export function useDraftsScreen() {
  const drafts = useSavedDrafts();
  const { search } = useLocation();
  const wide = useWideLayout();
  const params = new URLSearchParams(search);
  const open = !!params.get('compose');
  useDocumentTitle('Drafts');
  return {
    drafts,
    wide,
    open,
    /** Which row reads as open. A saved draft is keyed by the whole set of
     * params that seed it (draftEdits.draftKey), never by the bare id — so
     * this compares the pane URL's key, not `?draft=`, which matches nothing. */
    selected: open ? draftKey(search) : null,
    /** A draft the pane cannot hold (the window narrowed under it) goes to its own page. */
    pageFor: open && !wide ? composeOnPage(search) : null,
    hrefFor: (draftSearch: string) => draftHref(draftSearch, wide),
  };
}
