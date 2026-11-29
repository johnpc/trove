import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

const setPreference = vi.hoisted(() => vi.fn());
vi.mock('./useTheme', () => ({ useTheme: () => ({ preference: 'system', setPreference }) }));

import { pickPreference } from './themeStore';
import { ThemePicker } from './ThemePicker';

describe('ThemePicker', () => {
  it('offers the three options', () => {
    render(<ThemePicker />);
    expect(screen.getByTestId('theme-light')).toBeInTheDocument();
    expect(screen.getByTestId('theme-dark')).toBeInTheDocument();
    expect(screen.getByTestId('theme-system')).toBeInTheDocument();
    expect(screen.getByTestId('theme-picker')).toHaveAttribute('aria-label', 'Appearance');
  });

  it('pickPreference accepts only real preferences', () => {
    expect(pickPreference('dark')).toBe('dark');
    expect(pickPreference('system')).toBe('system');
    expect(pickPreference('neon')).toBeNull();
    expect(pickPreference(undefined)).toBeNull();
    expect(pickPreference(3)).toBeNull();
  });
});
