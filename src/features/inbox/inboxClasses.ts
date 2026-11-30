import type { InboxMode } from './useInbox';

/** What the page and its layout wear, so the stylesheet can tell the list
 * route, the split, and an empty list apart — decided here, not in JSX. */
export function inboxClasses(mode: InboxMode, wide: boolean, empty: boolean) {
  const page = ['inbox-page', `inbox-page--${mode}`];
  if (wide) page.push('inbox-page--wide');
  if (empty) page.push('inbox-page--empty');
  return {
    page: page.join(' '),
    layout: empty ? 'inbox__layout inbox__layout--empty' : 'inbox__layout',
  };
}
