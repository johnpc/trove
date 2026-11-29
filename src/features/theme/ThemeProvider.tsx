import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ThemeContext } from './ThemeContext';
import { applyTheme, readPreference, resolveTheme, writePreference } from './themeStore';
import type { ThemePreference } from './themeStore';
import { useSystemDark } from './useSystemDark';

/** Owns the theme preference: loads it from localStorage, applies it to the
 * document (and re-applies when the OS scheme flips), and persists changes. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setState] = useState<ThemePreference>(() =>
    readPreference(window.localStorage),
  );
  const systemDark = useSystemDark();

  useEffect(() => {
    applyTheme(document.documentElement, preference, systemDark);
  }, [preference, systemDark]);

  const setPreference = useCallback((pref: ThemePreference) => {
    writePreference(window.localStorage, pref);
    setState(pref);
  }, []);

  const value = useMemo(
    () => ({ preference, resolved: resolveTheme(preference, systemDark), setPreference }),
    [preference, systemDark, setPreference],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
