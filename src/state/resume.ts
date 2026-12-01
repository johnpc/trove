import { recallScreen } from './lastScreen';

/** How a launch opens. Decided once, before the router exists, as a plan:
 *
 * - `boot`: the URL to open at (null: stay where the app was opened).
 * - `beneath`: on a phone, the list to push ON TOP of Mailboxes once
 *   Mailboxes is on screen, with no animation — so the person lands on their
 *   list AND has Mailboxes underneath it to swipe back to, the way Apple Mail
 *   always does.
 *
 * Why it is shaped like this, twice over: a launch first resumed with a
 * navigation fired when the session woke, which Ionic in the native shell
 * DROPPED (the URL said /inbox, Mailboxes stayed on screen, All Inboxes did
 * nothing). Opening straight at the list fixed that but left nothing under
 * it, so the edge swipe had nowhere to go and the row's own swipe took it. A
 * push made after Mailboxes has entered lands when no transition is running,
 * so it cannot be dropped, and Ionic records Mailboxes beneath it. */
export interface BootPlan {
  boot: string | null;
  beneath: string | null;
}

/** Lists a phone reaches from Mailboxes, so they open with Mailboxes beneath. */
const UNDER_MAILBOXES = /^\/(inbox|archive|drafts|folder\/)/;

export function bootPlan(
  pathname: string,
  search: string,
  remembered: string | null,
  phone: boolean,
): BootPlan {
  const atRoot = pathname === '/';
  const target = atRoot ? remembered : pathname + search;
  if (!phone) return { boot: atRoot && remembered ? remembered : null, beneath: null };
  if (target && UNDER_MAILBOXES.test(target)) return { boot: '/mailboxes', beneath: target };
  return { boot: atRoot && remembered ? remembered : null, beneath: null };
}

/** The list still to push over Mailboxes, once; null when there is none. */
let beneath: string | null = null;

export function takeBeneath(): string | null {
  const t = beneath;
  beneath = null;
  return t;
}

/** Signed out: a remembered list belongs to the last person, not the next. */
export function forgetBeneath(): void {
  beneath = null;
}

/** Apply the plan to the address bar before React mounts. */
export function resumeAtBoot(
  loc: Pick<Location, 'pathname' | 'search'> = window.location,
  replace: (url: string) => void = (url) =>
    window.history.replaceState(window.history.state, '', url),
  phone: boolean = !window.matchMedia?.('(min-width: 768px)').matches,
): void {
  const plan = bootPlan(loc.pathname, loc.search, recallScreen(), phone);
  if (plan.boot) replace(plan.boot);
  beneath = plan.beneath;
}
