/** Notifications, as the app sees them: what this device asked for, and where
 * the OS permission stands. The server holds the same prefs on the device's
 * row (PushDevice) — the sync function is what decides to send. */
export type NotifyMode = 'KEEPS' | 'ALL' | 'OFF';

export interface NotifyPrefs {
  /** Banners: only for mail from people you've written to (the default), for
   * all new mail, or none. */
  notify: NotifyMode;
  /** The app icon's number: unread keeps, all unread, or none. */
  badge: NotifyMode;
}

export const DEFAULT_PREFS: NotifyPrefs = { notify: 'KEEPS', badge: 'KEEPS' };

/** unsupported: the web (no push here). prompt: never asked. granted / denied:
 * the person answered (a denial is changed in iOS Settings, not by us). */
export type PushPermission = 'unknown' | 'unsupported' | 'prompt' | 'granted' | 'denied';

const KEY = 'trove.notify';
const isMode = (v: string | undefined): v is NotifyMode =>
  v === 'KEEPS' || v === 'ALL' || v === 'OFF';

export function recallPrefs(): NotifyPrefs {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<
      Record<keyof NotifyPrefs, string>
    > | null;
    return {
      notify: isMode(raw?.notify) ? raw.notify : DEFAULT_PREFS.notify,
      badge: isMode(raw?.badge) ? raw.badge : DEFAULT_PREFS.badge,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function rememberPrefs(p: NotifyPrefs): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* storage full or forbidden: the server row still has them */
  }
}

/** The icon's number for an inbox: what the badge preference counts. */
export function badgeCount(
  mode: NotifyMode,
  inbox: readonly { read?: boolean | null; kept?: boolean | null }[],
): number {
  if (mode === 'OFF') return 0;
  const unread = inbox.filter((m) => !m.read);
  return mode === 'KEEPS' ? unread.filter((m) => m.kept).length : unread.length;
}
