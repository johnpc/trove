import type { InboxMode } from './useInbox';

/** What the page wears, so the stylesheet can tell the list route and the
 * split apart — decided here, not in JSX. An empty list changes NOTHING here:
 * emptying the Archive used to re-lay out the whole page (search widening,
 * divider vanishing, toast jumping), and a layout that moves under the hand
 * is worse than a pane with nothing open in it. */
export function inboxClasses(mode: InboxMode, wide: boolean) {
  const page = ['inbox-page', `inbox-page--${mode}`];
  if (wide) page.push('inbox-page--wide');
  return { page: page.join(' '), layout: 'inbox__layout' };
}
