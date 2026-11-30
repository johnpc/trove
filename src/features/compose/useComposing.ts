import { useLocation } from 'react-router-dom';
import { useSearchParam } from '../inbox/searchParam';
import type { InboxMode } from '../inbox/useInbox';
import { composeOnPage, isListPath, rememberList } from './composeInPane';
import { useRowsWhileComposing } from './rowsWhileComposing';

/** A list page's side of composing: whether a draft is open beside it, where
 * the rows lead while it is, and (on a narrow screen, which has no pane) where
 * the draft should go instead. Also records this list as the one a new draft
 * opens beside — only while it is the current page, since Ionic keeps the
 * pages the reader has left mounted and they see every location change. */
export function useComposing(mode: InboxMode, wide: boolean) {
  const location = useLocation();
  const open = !!useSearchParam('compose').value;
  const rows = useRowsWhileComposing(location);
  if (!open && isListPath(mode, location.pathname))
    rememberList(location.pathname, location.search);
  return {
    open,
    /** The draft has no pane here: send it to its own page. */
    pageFor: open && !wide ? composeOnPage(location.search) : null,
    hrefFor: rows.rowWhileComposing,
    selected: rows.quoteId,
  };
}
