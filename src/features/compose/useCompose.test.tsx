import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { makeMessage } from '../../test/fixtures';
import { makeQueryClient } from '../../test/queryWrapper';
import { INBOX_KEY } from '../inbox/inboxApi';

const mutations = vi.hoisted(() => ({ sendMail: vi.fn() }));
const models = vi.hoisted(() => ({
  Message: { get: vi.fn() },
  MessageBody: { get: vi.fn(async () => ({ data: null })) },
}));
const toast = vi.hoisted(() => ({ showToast: vi.fn() }));
const navigate = vi.hoisted(() => vi.fn());
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { mutations, models },
}));
vi.mock('../shell/toastBus', () => toast);
vi.mock('../settings/mailboxApi', () => ({
  useMailboxes: () => ({
    data: [{ id: 'mb-a', displayName: 'Personal', address: 'a@b.c' }],
    isSuccess: true,
    isError: false,
  }),
}));
vi.mock('react-router-dom', async (orig) => ({
  ...(await orig<typeof import('react-router-dom')>()),
  useNavigate: () => navigate,
}));
import { useCompose } from './useCompose';

const quoted = makeMessage({ id: 'q1', fromAddress: 'mom@family.demo', subject: 'Photos' });

const wrap = (entry: string) => {
  const qc = makeQueryClient();
  qc.setQueryData(INBOX_KEY, [quoted]);
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={[entry]}>{children}</MemoryRouter>
      </QueryClientProvider>
    );
  };
};

describe('useCompose', () => {
  beforeEach(() => vi.clearAllMocks());

  it('seeds a reply from the quoted message, sends it, toasts and goes back', async () => {
    mutations.sendMail.mockResolvedValue({ data: true });
    const { result } = renderHook(() => useCompose(), {
      wrapper: wrap('/compose?mode=reply&quote=q1'),
    });
    await waitFor(() => expect(result.current.draft).not.toBeNull());
    expect(result.current.draft).toMatchObject({
      kind: 'reply',
      to: 'mom@family.demo',
      subject: 'Re: Photos',
      mailboxId: quoted.mailboxId,
    });
    expect(result.current.problem).toBeNull();
    act(() => result.current.set('body', 'Lovely!' + (result.current.draft?.body ?? '')));
    await act(() => result.current.submit());
    await waitFor(() => expect(toast.showToast).toHaveBeenCalledWith('Sent', undefined, 4000));
    expect(mutations.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'mom@family.demo' }),
    );
    // A compose opened directly (the router's first entry) has nothing behind it.
    expect(navigate).toHaveBeenCalledWith('/inbox', { replace: true });
  });

  it('a new message starts blank in the first mailbox and refuses to send without a recipient', async () => {
    const { result } = renderHook(() => useCompose(), { wrapper: wrap('/compose') });
    await waitFor(() => expect(result.current.draft).not.toBeNull());
    expect(result.current.draft).toMatchObject({ kind: 'new', mailboxId: 'mb-a', to: '' });
    expect(result.current.problem).toMatch(/recipient/);
    await act(() => result.current.submit());
    // Nothing is sent and nothing new is said: the hint beside Send already
    // names the reason, and Send is disabled while it stands.
    expect(mutations.sendMail).not.toHaveBeenCalled();
    expect(result.current.error).toBeNull();
    expect(result.current.problem).toMatch(/recipient/);
  });

  it('knows when something was typed, and leaves to the inbox from a cold open', async () => {
    const { result } = renderHook(() => useCompose(), { wrapper: wrap('/compose') });
    await waitFor(() => expect(result.current.draft).not.toBeNull());
    expect(result.current.dirty).toBe(false);
    act(() => result.current.set('subject', ''));
    expect(result.current.dirty).toBe(false); // the seed already said so
    act(() => result.current.set('subject', 'Hi'));
    expect(result.current.dirty).toBe(true);
    act(() => result.current.leave());
    expect(navigate).toHaveBeenCalledWith('/inbox', { replace: true });
  });

  it('leaving from the pane drops the draft params and keeps the inbox (and its filter)', async () => {
    const { result } = renderHook(() => useCompose(), {
      wrapper: wrap('/inbox?mailbox=mb-a&compose=1&mode=reply&quote=q1'),
    });
    await waitFor(() => expect(result.current.draft).not.toBeNull());
    act(() => result.current.leave());
    expect(navigate).toHaveBeenCalledWith('/inbox?mailbox=mb-a', { replace: true });
  });

  it('what was typed survives a remount of the same draft (page ↔ pane), until it is left', async () => {
    const first = renderHook(() => useCompose(), { wrapper: wrap('/compose?mode=new') });
    await waitFor(() => expect(first.result.current.draft).not.toBeNull());
    act(() => first.result.current.set('body', 'kept across'));
    first.unmount();
    const again = renderHook(() => useCompose(), {
      wrapper: wrap('/inbox?compose=1&mode=new'),
    });
    await waitFor(() => expect(again.result.current.draft?.body).toBe('kept across'));
    act(() => again.result.current.leave());
    again.unmount();
    const fresh = renderHook(() => useCompose(), { wrapper: wrap('/compose?mode=new') });
    await waitFor(() => expect(fresh.result.current.draft).not.toBeNull());
    expect(fresh.result.current.draft?.body).toBe('');
  });

  it('quotes a message that is not in the inbox cache by fetching it', async () => {
    models.Message.get.mockResolvedValue({ data: makeMessage({ id: 'far', subject: 'Old one' }) });
    const { result } = renderHook(() => useCompose(), {
      wrapper: wrap('/compose?mode=forward&quote=far'),
    });
    expect(result.current.draft).toBeNull();
    await waitFor(() => expect(result.current.draft?.subject).toBe('Fwd: Old one'));
  });

  it('reports a failed send', async () => {
    mutations.sendMail.mockResolvedValue({
      data: null,
      errors: [{ message: 'Gmail needs permission' }],
    });
    const { result } = renderHook(() => useCompose(), {
      wrapper: wrap('/compose?to=a@b.com&subject=Hi'),
    });
    await waitFor(() => expect(result.current.draft).not.toBeNull());
    await act(() => result.current.submit());
    await waitFor(() => expect(result.current.error).toMatch(/Gmail needs permission/));
    // The only navigation is the draft being given its id on arrival; a failed
    // send leaves the screen where it is.
    expect(navigate.mock.calls.filter(([to]) => !/[?&]draft=/.test(String(to)))).toEqual([]);
  });
});
