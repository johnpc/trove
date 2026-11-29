import { describe, it, expect } from 'vitest';
import { applyTheme, readPreference, resolveTheme, THEME_KEY, writePreference } from './themeStore';

const memory = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
};

describe('themeStore', () => {
  it('reads a saved preference, defaulting to system for junk or nothing', () => {
    const s = memory();
    expect(readPreference(s)).toBe('system');
    s.setItem(THEME_KEY, 'dark');
    expect(readPreference(s)).toBe('dark');
    s.setItem(THEME_KEY, 'neon');
    expect(readPreference(s)).toBe('system');
    writePreference(s, 'light');
    expect(readPreference(s)).toBe('light');
  });

  it('resolves system to the OS scheme and explicit choices to themselves', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });

  it('applies data-theme + the Ionic dark class to the root element', () => {
    const root = document.createElement('html');
    applyTheme(root, 'dark', false);
    expect(root.dataset.theme).toBe('dark');
    expect(root.classList.contains('ion-palette-dark')).toBe(true);
    applyTheme(root, 'system', false);
    expect(root.dataset.theme).toBeUndefined();
    expect(root.classList.contains('ion-palette-dark')).toBe(false);
    applyTheme(root, 'system', true);
    expect(root.classList.contains('ion-palette-dark')).toBe(true);
  });
});
