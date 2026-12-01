import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { dataClient } from '../../lib/dataClient';
import { showToast } from '../shell/toastBus';
import { useAttachmentLink, useOpenAttachment } from './attachmentApi';

vi.mock('../../lib/dataClient', () => ({
  dataClient: { queries: { attachmentUrl: vi.fn() } },
  unwrap: (r: { data: string | null; errors?: { message: string }[] }) => {
    if (r.errors?.length) throw new Error(r.errors[0].message);
    return r.data;
  },
}));
vi.mock('../shell/toastBus', () => ({ showToast: vi.fn() }));

const FILE = { name: 'deck.pdf', size: 1, mime: 'application/pdf', part: 'A1' };
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);
const fakeTab = () => {
  const tab = { go: vi.fn(), abandon: vi.fn() };
  return { tab, opener: { open: () => tab } };
};

describe('useOpenAttachment', () => {
  afterEach(() => vi.clearAllMocks());

  it('opens the tab first, then sends it to the link', async () => {
    vi.mocked(dataClient.queries.attachmentUrl).mockResolvedValue({ data: 'https://x/f' } as never);
    const { tab, opener } = fakeTab();
    const { result } = renderHook(() => useOpenAttachment('m1', opener), { wrapper });
    act(() => result.current.mutate(FILE));
    await waitFor(() => expect(tab.go).toHaveBeenCalledWith('https://x/f'));
    expect(dataClient.queries.attachmentUrl).toHaveBeenCalledWith({ messageId: 'm1', part: 'A1' });
  });

  it('closes the tab and says why when the link fails', async () => {
    vi.mocked(dataClient.queries.attachmentUrl).mockResolvedValue({
      data: null,
      errors: [{ message: 'gone' }],
    } as never);
    const { tab, opener } = fakeTab();
    const { result } = renderHook(() => useOpenAttachment('m1', opener), { wrapper });
    act(() => result.current.mutate(FILE));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(tab.abandon).toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith("Couldn't open deck.pdf: gone");
  });

  it('minds an empty link', async () => {
    vi.mocked(dataClient.queries.attachmentUrl).mockResolvedValue({ data: '' } as never);
    const { tab, opener } = fakeTab();
    const { result } = renderHook(() => useOpenAttachment('m1', opener), { wrapper });
    act(() => result.current.mutate(FILE));
    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith("Couldn't open deck.pdf: No link came back."),
    );
    expect(tab.go).not.toHaveBeenCalled();
    expect(tab.abandon).toHaveBeenCalled();
  });

  it('the link for a thumbnail is fetched once and cached per message and part', async () => {
    vi.mocked(dataClient.queries.attachmentUrl).mockResolvedValue({ data: 'https://x/t' } as never);
    const client = new QueryClient();
    const wrap = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useAttachmentLink('m1', FILE, true), { wrapper: wrap });
    await waitFor(() => expect(result.current.data).toBe('https://x/t'));
    renderHook(() => useAttachmentLink('m1', FILE, true), { wrapper: wrap });
    expect(dataClient.queries.attachmentUrl).toHaveBeenCalledTimes(1);
    // Not an image, or too far down the list: nothing is asked for.
    const off = renderHook(() => useAttachmentLink('m1', { ...FILE, part: 'B' }, false), {
      wrapper: wrap,
    });
    expect(off.result.current.data).toBeUndefined();
    expect(dataClient.queries.attachmentUrl).toHaveBeenCalledTimes(1);
  });
});
