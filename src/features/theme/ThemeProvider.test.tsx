import { act, render, screen } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { ThemeProvider } from './ThemeProvider';
import { useTheme } from './useTheme';

type Listener = (e: { matches: boolean }) => void;
function mockMatchMedia(matches: boolean) {
  const listeners = new Set<Listener>();
  window.matchMedia = vi.fn().mockReturnValue({
    matches,
    addEventListener: (_: string, l: Listener) => listeners.add(l),
    removeEventListener: (_: string, l: Listener) => listeners.delete(l),
  });
  return (next: boolean) => listeners.forEach((l) => l({ matches: next }));
}

function Probe() {
  const t = useTheme();
  return (
    <div>
      <span data-testid="pref">{t.preference}</span>
      <span data-testid="resolved">{t.resolved}</span>
      <button onClick={() => t.setPreference('dark')}>dark</button>
    </div>
  );
}

describe('ThemeProvider', () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme;
    document.documentElement.classList.remove('ion-palette-dark');
  });

  it('follows the OS by default and reacts to OS changes', () => {
    const flip = mockMatchMedia(false);
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('pref')).toHaveTextContent('system');
    expect(screen.getByTestId('resolved')).toHaveTextContent('light');
    act(() => flip(true));
    expect(screen.getByTestId('resolved')).toHaveTextContent('dark');
    expect(document.documentElement.classList.contains('ion-palette-dark')).toBe(true);
  });

  it('persists an explicit choice and applies it', () => {
    mockMatchMedia(false);
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    act(() => screen.getByText('dark').click());
    expect(window.localStorage.getItem('trove.theme')).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('useTheme throws outside a provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/within a ThemeProvider/);
    spy.mockRestore();
  });
});
