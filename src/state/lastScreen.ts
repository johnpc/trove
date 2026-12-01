/** The list screen the person was last on, so a launch lands there again —
 * Mail resumes where you left it, it does not start you over at Mailboxes.
 * Only list screens are remembered (a message or a draft is not a place to
 * wake up in); the entry is dropped on sign-out. */
const KEY = 'trove.lastScreen';
const LIST = /^\/(mailboxes$|inbox|archive|folder\/)/;

export function rememberScreen(path: string): void {
  if (!LIST.test(path)) return;
  try {
    localStorage.setItem(KEY, path);
  } catch {
    /* storage can be full or forbidden; a forgotten screen is the only cost */
  }
}

export function recallScreen(): string | null {
  try {
    const v = localStorage.getItem(KEY);
    return v && LIST.test(v) ? v : null;
  } catch {
    return null;
  }
}

export function forgetScreen(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to forget */
  }
}
