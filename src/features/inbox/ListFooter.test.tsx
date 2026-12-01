import { fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { ListFooter } from './ListFooter';

describe('ListFooter', () => {
  it('filter opens a sheet of kinds, search asks the list, compose links out', () => {
    const onKind = vi.fn();
    const onSearch = vi.fn();
    render(
      <MemoryRouter>
        <ListFooter kind="unread" onKind={onKind} onSearch={onSearch} />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('list-filter')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByTestId('list-filter'));
    const sheet = screen.getByTestId('filter-sheet') as HTMLElement & {
      buttons: { text: string; role?: string; handler?: () => void }[];
    };
    expect(sheet.buttons.map((b) => b.text)).toEqual(['All', 'Unread', 'Kept', 'Seen', 'Cancel']);
    expect(sheet.buttons[1].role).toBe('selected');
    sheet.buttons[2].handler?.();
    expect(onKind).toHaveBeenCalledWith('kept');
    fireEvent.click(screen.getByTestId('list-search'));
    expect(onSearch).toHaveBeenCalled();
    expect(screen.getByTestId('open-compose')).toHaveAttribute('router-link', '/compose');
  });
});
