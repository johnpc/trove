import { useState } from 'react';
import { useComposing } from '../compose/useComposing';
import { useMailboxes } from '../settings/mailboxApi';
import { useDocumentTitle } from '../shell/useDocumentTitle';
import { useRememberScreen } from '../shell/useRememberScreen';
import { useRailLayout, useWideLayout } from '../shell/useWideLayout';
import { inboxClasses } from './inboxClasses';
import { useKnownAddresses } from './knownSendersApi';
import { useListCopy } from './listCopy';
import { listTargets } from './listTargets';
import { useSearchParam } from './searchParam';
import { searchShown } from './searchField';
import { useInbox, type InboxMode } from './useInbox';
import { useListKind } from './useListKind';
import { useMailboxFilter } from './useMailboxFilter';
import { usePane } from './usePane';
import { useSeenObserver } from './useSeenObserver';
import { useOtherMatches } from './useOtherMatches';
import { useSelection } from './useSelection';

/** Everything the list screen knows, in one place, so the screen itself is
 * only what it renders. */
export function useListScreen(mode: InboxMode) {
  const filter = useMailboxFilter();
  const search = useSearchParam('q');
  const { kind, setKind } = useListKind();
  const wide = useWideLayout();
  const rail = useRailLayout();
  // The phone hides the search field until asked (Apple Mail's shape); a query
  // keeps it open. From the rail up it is always there.
  const [searchOpen, setSearchOpen] = useState(false);
  const composing = useComposing(mode, wide);
  const inbox = useInbox(mode, filter.selected, search.value ?? '', kind);
  const mailboxes = useMailboxes();
  const known = useKnownAddresses();
  const observe = useSeenObserver(inbox.markSeen);
  const { open, advance, status } = usePane(mode, inbox, wide && !composing.open);
  const rows = listTargets(wide, composing, open);
  const selection = useSelection(inbox.messages);
  const elsewhere = useOtherMatches(mode, search.value ?? '');
  const copy = useListCopy(mode);
  useDocumentTitle(copy.title);
  useRememberScreen();
  const cls = inboxClasses(mode, wide);
  return {
    filter,
    search,
    kind,
    setKind,
    wide,
    rail,
    showSearch: searchShown(rail, searchOpen, search.value),
    toggleSearch: () => setSearchOpen((o) => !o),
    closeSearch: () => setSearchOpen(false),
    composing,
    inbox,
    mailboxes,
    known,
    observe,
    // A pull-down only works where ion-content scrolls (the phone); a wide
    // screen scrolls the list column itself, so it gets a header control.
    refresh: rail ? { fetching: inbox.fetching, onRefresh: () => void inbox.refetch() } : undefined,
    pane: { open, advance, status },
    rows,
    selection,
    elsewhere,
    copy,
    cls,
  };
}
