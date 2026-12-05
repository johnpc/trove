import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { dataClient } from '../../lib/dataClient';
import { makeMessage } from '../../test/fixtures';
import { useBodyHtml } from './useBodyHtml';

vi.mock('../../lib/dataClient', () => ({
  dataClient: { queries: { messageHtmlUrl: vi.fn() } },
  unwrap: (r: { data: string | null; errors?: { message: string }[] }) => {
    if (r.errors?.length) throw new Error(r.errors[0].message);
    return r.data;
  },
}));

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);
const linkTo = vi.mocked(dataClient.queries.messageHtmlUrl);

describe('useBodyHtml', () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders the HTML that came with the message, and fetches nothing', () => {
    const { result } = renderHook(() => useBodyHtml(makeMessage({ bodyHtml: '<p>hi</p>' })), {
      wrapper,
    });
    expect(result.current).toEqual({ html: '<p>hi</p>', note: null });
    expect(linkTo).not.toHaveBeenCalled();
  });

  it('fetches HTML left at the provider, the text standing in until it lands', async () => {
    linkTo.mockResolvedValue({ data: 'https://s3/body.txt' } as never);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('<p>Your mail today</p>')),
    );
    const m = { ...makeMessage({ id: 'd1', bodyHtml: null }), htmlAtProvider: true };
    const { result } = renderHook(() => useBodyHtml(m), { wrapper });
    expect(result.current).toEqual({ html: null, note: 'Loading the full message…' });
    await waitFor(() => expect(result.current.html).toBe('<p>Your mail today</p>'));
    expect(result.current.note).toBeNull();
    expect(linkTo).toHaveBeenCalledWith({ messageId: 'd1' });
  });

  it('keeps the text, and says so, when the full message does not load', async () => {
    linkTo.mockResolvedValue({ data: 'https://s3/body.txt' } as never);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('gone', { status: 403 })),
    );
    const m = { ...makeMessage({ id: 'd2', bodyHtml: null }), htmlAtProvider: true };
    const { result } = renderHook(() => useBodyHtml(m), { wrapper });
    await waitFor(() =>
      expect(result.current.note).toBe('Showing the text version: the full message did not load.'),
    );
    expect(result.current.html).toBeNull();
  });

  it('a demo mailbox (no link) settles on the text with no note', async () => {
    linkTo.mockResolvedValue({ data: null } as never);
    const m = { ...makeMessage({ id: 'd3', bodyHtml: null }), htmlAtProvider: true };
    const { result } = renderHook(() => useBodyHtml(m), { wrapper });
    await waitFor(() => expect(result.current.note).toBeNull());
    expect(result.current.html).toBeNull();
  });
});
