import { fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import type { MailboxRecord } from '../../lib/dataClient';
import { MailboxChips } from './MailboxChips';

const mb = (id: string, displayName: string) => ({ id, displayName }) as MailboxRecord;

describe('MailboxChips', () => {
  it('renders nothing for a single mailbox', () => {
    const { container } = render(
      <MailboxChips mailboxes={[mb('a', 'Personal')]} selected={null} onSelect={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
  it('offers All plus one chip per mailbox, marking the selection', () => {
    const onSelect = vi.fn();
    render(
      <MailboxChips
        mailboxes={[mb('a', 'Personal'), mb('b', 'Work')]}
        selected="b"
        onSelect={onSelect}
      />,
    );
    expect(screen.getByTestId('chip-b')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('chip-all')).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(screen.getByTestId('chip-a'));
    expect(onSelect).toHaveBeenCalledWith('a');
  });
});
