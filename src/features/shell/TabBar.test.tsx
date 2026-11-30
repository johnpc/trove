import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import { TabBar } from './TabBar';

describe('TabBar', () => {
  it('marks the active tab and links both destinations', () => {
    render(
      <MemoryRouter>
        <TabBar active="You" />
      </MemoryRouter>,
    );
    const target = (id: string) =>
      (screen.getByTestId(id) as HTMLElement & { routerLink?: string }).routerLink;
    expect(target('tab-mail')).toBe('/inbox');
    expect(target('tab-you')).toBe('/settings');
    expect(screen.getByTestId('tab-you')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('tab-mail')).not.toHaveAttribute('aria-current');
  });

  it('the Mail tab wears the logo', () => {
    render(
      <MemoryRouter>
        <TabBar active="Mail" />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('tab-mail').querySelector('img')).toHaveAttribute('src', '/logo.svg');
  });
});
