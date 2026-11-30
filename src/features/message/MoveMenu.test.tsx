import { fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { MoveMenu } from './MoveMenu';

const folders = [
  { id: 'f1', mailboxId: 'mb', externalId: 'Receipts', name: 'Receipts' },
  { id: 'f2', mailboxId: 'mb', externalId: 'Travel', name: 'Travel' },
] as never as Parameters<typeof MoveMenu>[0]['folders'];

describe('MoveMenu', () => {
  it('renders nothing when there is nowhere to move to', () => {
    render(<MoveMenu m={makeMessage()} folders={[]} onMove={vi.fn()} />);
    expect(screen.queryByTestId('detail-move')).toBeNull();
  });

  it('opens a sheet listing the other folders, plus Inbox for a filed message', () => {
    const onMove = vi.fn();
    render(<MoveMenu m={makeMessage({ folder: 'Travel' })} folders={folders} onMove={onMove} />);
    fireEvent.click(screen.getByTestId('detail-move'));
    const sheet = screen.getByTestId('move-sheet') as HTMLElement & {
      buttons: { text: string; handler?: () => void }[];
    };
    expect(sheet.buttons.map((b) => b.text)).toEqual(['Inbox', 'Receipts', 'Cancel']);
    sheet.buttons[1].handler?.();
    expect(onMove).toHaveBeenCalledWith(folders[0]);
    sheet.buttons[0].handler?.();
    expect(onMove).toHaveBeenCalledWith(null);
  });
});
