import { fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { makeMessage } from '../../test/fixtures';
import { MoreMenu } from './MoreMenu';

const folders = [{ id: 'f1', mailboxId: 'mb', externalId: 'Receipts', name: 'Receipts' }] as never;

describe('MoreMenu', () => {
  it('opens a sheet with what varies by message: Reply all, read toggle, every folder', () => {
    const onToggleRead = vi.fn();
    const onMove = vi.fn();
    render(
      <MemoryRouter>
        <MoreMenu
          m={makeMessage({ read: true, folder: 'Travel' })}
          onToggleRead={onToggleRead}
          folders={folders}
          onMove={onMove}
          canReplyAll
        />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByTestId('detail-more'));
    const sheet = screen.getByTestId('more-sheet') as HTMLElement & {
      isOpen: boolean;
      buttons: { text: string; handler?: () => void }[];
    };
    expect(sheet.isOpen).toBe(true);
    expect(sheet.buttons.map((b) => b.text)).toEqual([
      'Reply all',
      'Mark unread',
      'Move to Inbox',
      'Move to Receipts',
      'Cancel',
    ]);
    sheet.buttons[1].handler?.();
    expect(onToggleRead).toHaveBeenCalled();
    sheet.buttons[3].handler?.();
    expect(onMove).toHaveBeenCalledWith(folders[0]);
    sheet.buttons[2].handler?.();
    expect(onMove).toHaveBeenCalledWith(null);
  });

  it('offers only what applies', () => {
    render(
      <MemoryRouter>
        <MoreMenu m={makeMessage({ read: false })} />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByTestId('detail-more'));
    const sheet = screen.getByTestId('more-sheet') as HTMLElement & { buttons: { text: string }[] };
    expect(sheet.buttons.map((b) => b.text)).toEqual(['Cancel']);
  });
});
