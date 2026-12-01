/** Where the app sends you when the session and the URL disagree. ONE place
 * decides, and only in one direction: a signed-in user on an entry screen goes
 * to the inbox. Signed-out users are never redirected — protected screens
 * render the welcome screen in place instead, so boot needs no navigation at
 * all (Ionic's outlet drops navigations that land mid-transition). */
import type { AuthState } from './auth';

/** Screens that only make sense signed OUT. */
const ENTRY = new Set(['/welcome', '/signin', '/signup', '/reset']);

export const isEntryPath = (pathname: string): boolean => ENTRY.has(pathname);

/** The path to replace the current one with, or null to stay put. A phone
 * lands on Mailboxes (Apple Mail's first screen); a sidebar screen on the inbox. */
export function redirectFor(
  status: AuthState['status'],
  pathname: string,
  phone = false,
  remembered: string | null = null,
): string | null {
  if (status !== 'authenticated' || !isEntryPath(pathname)) return null;
  // Where they left off beats the default: Mail resumes, it does not restart.
  return remembered ?? (phone ? '/mailboxes' : '/inbox');
}
