import type { InboxMode } from './useInbox';

/** What the field says it will search. */
export const searchPlaceholder = (mode: InboxMode): string =>
  mode === 'archive'
    ? 'Search the archive'
    : mode === 'folder'
      ? 'Search this folder'
      : 'Search mail';

/** A phone's search field is modal to the list: it takes the rows' room, so
 * Mail pairs it with Cancel (the x only clears the words). Beside a sidebar
 * the field is permanent furniture and has nothing to cancel. */
export const cancelMode = (rail: boolean): 'never' | 'always' => (rail ? 'never' : 'always');
