import { recallScreen } from './lastScreen';

/** Where a launch should OPEN: the remembered list screen when the app starts
 * at its root, else wherever it was opened. A pure decision, made once, before
 * the router exists.
 *
 * It used to be a navigation fired when the session woke. In the native shell
 * Ionic dropped that navigation (it landed while the first page was entering),
 * so the URL said /inbox while Mailboxes stayed on screen — and tapping "All
 * Inboxes", whose link was the URL already current, did nothing at all. A URL
 * set before the first render cannot be dropped: there is nothing to race.
 * Signed out, the remembered screen renders the welcome screen in place, like
 * every protected screen (and sign-out forgets it anyway). */
export function bootPath(pathname: string, remembered: string | null): string | null {
  return pathname === '/' && remembered ? remembered : null;
}

/** Apply the decision to the address bar before React mounts. */
export function resumeAtBoot(
  pathname: string = window.location.pathname,
  replace: (url: string) => void = (url) =>
    window.history.replaceState(window.history.state, '', url),
): void {
  const target = bootPath(pathname, recallScreen());
  if (target) replace(target);
}
