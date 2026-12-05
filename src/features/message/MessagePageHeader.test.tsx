import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { onToast } from '../shell/toastBus';

const write = vi.fn();
vi.mock('@capacitor/clipboard', () => ({
  Clipboard: { write: (o: { string: string }) => write(o) },
}));
import { makeMessage } from '../../test/fixtures';
import { MessagePageHeader } from './MessagePageHeader';

describe('MessagePageHeader', () => {
  it('leads with the name, says "To: me", and shows addresses only on a tap', () => {
    const m = makeMessage({
      fromName: 'Airbnb',
      fromAddress: 'automated_at_airbnb_com_x@privaterelay.appleid.com',
      to: 'Me <me@trove.demo>',
      cc: null,
    });
    render(<MessagePageHeader m={m} selves={['me@trove.demo']} />);
    const header = screen.getByTestId('message-header');
    expect(header).toHaveTextContent('Airbnb');
    expect(header).toHaveTextContent('To: me');
    expect(header).not.toHaveTextContent('privaterelay');
    fireEvent.click(screen.getByTestId('message-details-toggle'));
    expect(screen.getByTestId('message-details')).toHaveTextContent('privaterelay');
    fireEvent.click(screen.getByTestId('message-details-toggle'));
    expect(screen.queryByTestId('message-details')).toBeNull();
  });

  beforeEach(() => write.mockReset());

  it('lists every address in full, the alias it was sent to included, each with a copy button', async () => {
    const m = makeMessage({
      fromName: 'Airbnb',
      fromAddress: 'automated@airbnb.com',
      to: 'John <cozy_vitals.08@icloud.com>, Ann <ann@x.io>',
      cc: 'bob@y.io',
    });
    render(<MessagePageHeader m={m} selves={['cozy_vitals.08@icloud.com']} />);
    fireEvent.click(screen.getByTestId('message-details-toggle'));
    const details = screen.getByTestId('message-details');
    expect(details).toHaveTextContent('John (me)');
    expect(screen.getAllByTestId('details-address').map((e) => e.textContent)).toEqual([
      'automated@airbnb.com',
      'cozy_vitals.08@icloud.com',
      'ann@x.io',
      'bob@y.io',
    ]);
    const toasts: string[] = [];
    const off = onToast((t) => toasts.push(t.message));
    write.mockResolvedValue(undefined);
    fireEvent.click(screen.getByRole('button', { name: 'Copy cozy_vitals.08@icloud.com' }));
    await waitFor(() => expect(toasts).toEqual(['Copied cozy_vitals.08@icloud.com']));
    expect(write).toHaveBeenCalledWith({ string: 'cozy_vitals.08@icloud.com' });
    off();
  });

  it('a message with no To line still says who it reached', () => {
    render(<MessagePageHeader m={makeMessage({ to: null })} />);
    expect(screen.getByTestId('message-header')).toHaveTextContent('To: me');
  });
});
