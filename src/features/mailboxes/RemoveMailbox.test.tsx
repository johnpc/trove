import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';

const remove = vi.hoisted(() => ({ mutate: vi.fn(), isPending: false }));
vi.mock('./connectApi', () => ({ useRemoveMailbox: () => remove }));
const toast = vi.hoisted(() => ({ showToast: vi.fn() }));
vi.mock('../shell/toastBus', () => toast);

import { RemoveMailbox } from './RemoveMailbox';

const mb = {
  id: 'mb1',
  address: 'john@example.com',
  displayName: 'Personal',
} as never as Parameters<typeof RemoveMailbox>[0]['mb'];

describe('RemoveMailbox', () => {
  it('asks first, then removes and says so', () => {
    render(
      <MemoryRouter>
        <RemoveMailbox mb={mb} />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByTestId('mailbox-remove'));
    const alert = screen.getByTestId('mailbox-remove-confirm') as HTMLElement & {
      isOpen: boolean;
      buttons: { text: string; handler?: () => void }[];
    };
    expect(alert.isOpen).toBe(true);
    expect(alert.buttons.map((b) => b.text)).toEqual(['Cancel', 'Remove']);
    alert.buttons[1].handler?.();
    expect(remove.mutate).toHaveBeenCalledWith('mb1', expect.anything());
    // The success path: a toast, and back to You.
    const opts = remove.mutate.mock.calls[0][1] as { onSuccess: () => void };
    opts.onSuccess();
    expect(toast.showToast).toHaveBeenCalledWith('Removed john@example.com.');
  });
});
