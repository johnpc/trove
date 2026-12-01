import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { makeMessage } from '../../test/fixtures';
import { makeQueryClient, queryWrapper } from '../../test/queryWrapper';

const mutations = vi.hoisted(() => ({ unsubscribe: vi.fn() }));
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { mutations },
}));
const toast = vi.hoisted(() => ({ showToast: vi.fn() }));
vi.mock('../shell/toastBus', () => toast);

import { UnsubscribeBanner } from './UnsubscribeBanner';

describe('UnsubscribeBanner', () => {
  it('shows nothing for a message with no way out', () => {
    render(<UnsubscribeBanner m={makeMessage()} />);
    expect(screen.queryByTestId('message-unsubscribe')).toBeNull();
  });

  it('names the list, leaves it, and says so — opening the page when that is all the list offers', async () => {
    const m = makeMessage({ fromName: 'The Daily Brief', unsubscribe: '<https://l.example/u>' });
    mutations.unsubscribe.mockResolvedValueOnce({ data: '' });
    const { unmount } = render(<UnsubscribeBanner m={m} />, {
      wrapper: queryWrapper(makeQueryClient()),
    });
    expect(screen.getByTestId('message-unsubscribe')).toHaveTextContent('mailing list');
    fireEvent.click(screen.getByTestId('message-unsubscribe-button'));
    await waitFor(() =>
      expect(toast.showToast).toHaveBeenCalledWith('Unsubscribed from The Daily Brief.'),
    );
    expect(screen.getByTestId('message-unsubscribe')).toHaveTextContent('left this mailing list');
    unmount();
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    mutations.unsubscribe.mockResolvedValueOnce({ data: 'https://l.example/u' });
    render(<UnsubscribeBanner m={m} />, { wrapper: queryWrapper(makeQueryClient()) });
    fireEvent.click(screen.getByTestId('message-unsubscribe-button'));
    await waitFor(() =>
      expect(open).toHaveBeenCalledWith('https://l.example/u', '_blank', 'noopener'),
    );
    open.mockRestore();
  });
});
