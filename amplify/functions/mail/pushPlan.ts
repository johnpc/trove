import type { FreshMail } from './fresh';

/** What a device asked for (Settings → Notifications). */
export type NotifyMode = 'KEEPS' | 'ALL' | 'OFF';
export interface DevicePrefs {
  notify: NotifyMode;
  badge: NotifyMode;
}

/** Unread mail in the inbox right now, all of it and the kept part. */
export interface UnreadCounts {
  all: number;
  keeps: number;
}

/** One APNs notification: a banner (with a badge), or a badge alone. */
export interface Push {
  alert: { title: string; body: string } | null;
  badge: number | null;
  /** Opened on tap: the message, when the banner is about exactly one. */
  messageId: string | null;
  /** Banners about the same thing replace each other instead of stacking. */
  collapseId: string;
}

const badgeFor = (mode: NotifyMode, c: UnreadCounts): number | null =>
  mode === 'OFF' ? null : mode === 'KEEPS' ? c.keeps : c.all;

const names = (mail: readonly FreshMail[]): string => {
  const people = [...new Set(mail.map((m) => m.fromName))];
  if (people.length <= 2) return people.join(' and ');
  return `${people.slice(0, 2).join(', ')} and ${people.length - 2} more`;
};

function alertFor(mail: readonly FreshMail[], mode: NotifyMode) {
  if (mail.length === 1) return { title: mail[0].fromName, body: mail[0].subject };
  const what = mode === 'KEEPS' ? 'from people you know' : 'messages';
  return { title: `${mail.length} new ${what}`, body: names(mail) };
}

/** The notification for one device after a sync pass, or null for none.
 * "Keeps only" — the default — banners only for mail from people this person
 * has written to; everything else at most moves the badge. One pass makes ONE
 * banner, however much arrived, so a burst of mail is one buzz. */
export function pushFor(
  prefs: DevicePrefs,
  fresh: readonly FreshMail[],
  counts: UnreadCounts,
): Push | null {
  const told =
    prefs.notify === 'OFF'
      ? []
      : prefs.notify === 'KEEPS'
        ? fresh.filter((m) => m.kept)
        : [...fresh];
  const badge = badgeFor(prefs.badge, counts);
  const counted = prefs.badge === 'ALL' ? fresh.length : fresh.filter((m) => m.kept).length;
  // Nothing to say and nothing the badge counts arrived: stay quiet.
  if (!told.length && (badge === null || counted === 0)) return null;
  return {
    alert: told.length ? alertFor(told, prefs.notify) : null,
    badge,
    messageId: told.length === 1 ? told[0].id : null,
    collapseId: told.length === 1 ? `m-${told[0].id}` : 'new-mail',
  };
}
