import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DeleteAccountState } from '../../state/deleteAccount';

const hook = vi.hoisted(() => ({
  state: { status: 'idle', error: null } as DeleteAccountState,
  ask: vi.fn(),
  cancel: vi.fn(),
  confirm: vi.fn(),
}));
vi.mock('./useDeleteAccount', () => ({ useDeleteAccount: () => hook }));

import { DeleteAccount } from './DeleteAccount';

type Alert = HTMLElement & { isOpen: boolean; buttons: { text: string; handler?: () => void }[] };

describe('DeleteAccount', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    hook.state = { status: 'idle', error: null };
  });

  it('asks on tap; the alert names the account and its Delete button confirms', () => {
    const { rerender } = render(<DeleteAccount email="a@b.com" />);
    fireEvent.click(screen.getByTestId('settings-delete-account'));
    expect(hook.ask).toHaveBeenCalled();
    expect((screen.getByTestId('settings-delete-confirm') as Alert).isOpen).toBe(false);
    hook.state = { status: 'confirming', error: null };
    rerender(<DeleteAccount email="a@b.com" />);
    const alert = screen.getByTestId('settings-delete-confirm') as Alert;
    expect(alert.isOpen).toBe(true);
    expect(alert.getAttribute('message')).toContain('a@b.com');
    expect(alert.buttons.map((b) => b.text)).toEqual(['Cancel', 'Delete']);
    alert.buttons[1].handler?.();
    expect(hook.confirm).toHaveBeenCalled();
  });

  it('shows progress while deleting and the reason when it failed', () => {
    hook.state = { status: 'deleting', error: null };
    const { rerender } = render(<DeleteAccount email="a@b.com" />);
    expect(screen.getByTestId('settings-delete-account')).toHaveTextContent('Deleting…');
    expect(screen.queryByTestId('settings-delete-error')).toBeNull();
    hook.state = { status: 'failed', error: 'Mailbox busy' };
    rerender(<DeleteAccount email="a@b.com" />);
    expect(screen.getByTestId('settings-delete-account')).toHaveTextContent('Delete account');
    expect(screen.getByTestId('settings-delete-error')).toHaveTextContent('Mailbox busy');
  });
});
