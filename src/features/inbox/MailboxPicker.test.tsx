import { fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import type { MailboxRecord } from '../../lib/dataClient';
import { MailboxPicker } from './MailboxPicker';

const mb = (id: string, displayName: string) => ({ id, displayName }) as MailboxRecord;

describe('MailboxPicker', () => {
  it('is just the title with one mailbox', () => {
    render(
      <MailboxPicker
        title="Inbox"
        mailboxes={[mb('a', 'Personal')]}
        selected={null}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.queryByTestId('mailbox-picker')).toBeNull();
    expect(screen.getByText('Inbox')).toBeInTheDocument();
  });

  it('names the chosen mailbox, or the list, and opens a sheet of mailboxes', () => {
    const onSelect = vi.fn();
    const boxes = [mb('a', 'Personal'), mb('b', 'Work')];
    const { rerender } = render(
      <MailboxPicker title="Inbox" mailboxes={boxes} selected={null} onSelect={onSelect} />,
    );
    expect(screen.getByTestId('mailbox-picker')).toHaveTextContent('Inbox');
    rerender(<MailboxPicker title="Inbox" mailboxes={boxes} selected="b" onSelect={onSelect} />);
    expect(screen.getByTestId('mailbox-picker')).toHaveTextContent('Work');
    fireEvent.click(screen.getByTestId('mailbox-picker'));
    const sheet = screen.getByTestId('mailbox-sheet') as HTMLElement & {
      isOpen: boolean;
      buttons: { text: string; handler?: () => void }[];
    };
    expect(sheet.isOpen).toBe(true);
    expect(sheet.buttons.map((b) => b.text)).toEqual(['All', 'Personal', 'Work', 'Cancel']);
    sheet.buttons[2].handler?.();
    expect(onSelect).toHaveBeenCalledWith('b');
    sheet.buttons[0].handler?.();
    expect(onSelect).toHaveBeenCalledWith(null);
  });
});
