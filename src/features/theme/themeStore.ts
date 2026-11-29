/** Theme preference persistence + application. Pure over its inputs so the
 * resolution rule is unit-testable; `applyTheme` is the one DOM side effect. */
export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_KEY = 'trove.theme';
const PREFERENCES: ThemePreference[] = ['light', 'dark', 'system'];

const isPreference = (v: string | null): v is ThemePreference =>
  PREFERENCES.includes(v as ThemePreference);

/** Narrow a loose value (e.g. a segment's) to a preference, or null for anything else. */
export function pickPreference(v: string | number | null | undefined): ThemePreference | null {
  return typeof v === 'string' && isPreference(v) ? v : null;
}

/** The saved preference, defaulting to following the OS. */
export function readPreference(storage: Pick<Storage, 'getItem'>): ThemePreference {
  const raw = storage.getItem(THEME_KEY);
  return isPreference(raw) ? raw : 'system';
}

export function writePreference(storage: Pick<Storage, 'setItem'>, pref: ThemePreference): void {
  storage.setItem(THEME_KEY, pref);
}

/** What actually renders: an explicit choice wins, else the OS scheme. */
export function resolveTheme(pref: ThemePreference, systemDark: boolean): ResolvedTheme {
  if (pref === 'system') return systemDark ? 'dark' : 'light';
  return pref;
}

/** Apply to the document: `data-theme` drives our --tv-* tokens, and Ionic's
 * class-based dark palette (`ion-palette-dark`) follows the same resolution. */
export function applyTheme(root: HTMLElement, pref: ThemePreference, systemDark: boolean): void {
  const resolved = resolveTheme(pref, systemDark);
  if (pref === 'system') delete root.dataset.theme;
  else root.dataset.theme = pref;
  root.classList.toggle('ion-palette-dark', resolved === 'dark');
}
