import { createContext } from 'react';
import type { ResolvedTheme, ThemePreference } from './themeStore';

export interface ThemeContextValue {
  preference: ThemePreference;
  resolved: ResolvedTheme;
  setPreference: (pref: ThemePreference) => void;
}

/** Theme context; consumed via useTheme. Null until a provider mounts. */
export const ThemeContext = createContext<ThemeContextValue | null>(null);
