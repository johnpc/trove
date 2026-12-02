import type { NotifyMode } from '../../state/notify';

/** The words for each choice, in the order they are offered. */
// "Keeps", the app's own word (and the badge's "Unread keeps"); the sentence
// under the choice says what it means. "People you know" was cut to
// "People you kn…" in a third of an iPhone's width.
export const BANNER_CHOICES: readonly [NotifyMode, string][] = [
  ['KEEPS', 'Keeps'],
  ['ALL', 'All mail'],
  ['OFF', 'Off'],
];
export const BADGE_CHOICES: readonly [NotifyMode, string][] = [
  ['KEEPS', 'Unread keeps'],
  ['ALL', 'All unread'],
  ['OFF', 'Off'],
];

/** A segment's value, loosely typed by Ionic, as a mode (unknown reads as the default). */
export const pickedMode = (v: string | number | null | undefined): NotifyMode =>
  v === 'ALL' || v === 'OFF' ? v : 'KEEPS';

/** One sentence under the choices, saying what the current one does. */
export function bannerHint(mode: NotifyMode): string {
  if (mode === 'KEEPS')
    return 'A banner when someone you’ve written to sends mail — the mail Trove keeps. Everything else waits quietly in the inbox.';
  if (mode === 'ALL') return 'A banner for every new message.';
  return 'No banners. New mail waits in the inbox.';
}
