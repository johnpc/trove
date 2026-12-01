import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { makeQueryClient, queryWrapper } from '../../test/queryWrapper';
import { KNOWN_SENDERS_KEY } from '../inbox/knownSendersApi';
import type { Draft } from './composeDraft';

const mutations = vi.hoisted(() => ({ sendMail: vi.fn() }));
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { mutations },
}));
import { useSendMail } from './composeApi';

const draft: Draft = {
  kind: 'new',
  mailboxId: 'mb',
  bcc: '',
  attachments: '',
  to: 'Ann <ann@c.org>, bob@d.com',
  subject: 'Hi',
  cc: 'Cy <cy@d.com>',
  references: null,
  body: 'Hello',
  inReplyTo: '<x@y>',
  threadId: 't1',
};

describe('useSendMail', () => {
  beforeEach(() => vi.clearAllMocks());

  it('sends the draft and adds the recipients to the known senders cache', async () => {
    const qc = makeQueryClient();
    qc.setQueryData(KNOWN_SENDERS_KEY, new Set(['mom@family.demo']));
    mutations.sendMail.mockResolvedValue({ data: true });
    const { result } = renderHook(() => useSendMail(), { wrapper: queryWrapper(qc) });
    act(() => result.current.mutate(draft));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mutations.sendMail).toHaveBeenCalledWith({
      mailboxId: 'mb',
      to: draft.to,
      cc: 'Cy <cy@d.com>',
      subject: 'Hi',
      body: 'Hello',
      inReplyTo: '<x@y>',
      threadId: 't1',
    });
    // Cc recipients become known senders too: their replies are kept by default.
    expect([...(qc.getQueryData(KNOWN_SENDERS_KEY) as Set<string>)].sort()).toEqual([
      'ann@c.org',
      'bob@d.com',
      'cy@d.com',
      'mom@family.demo',
    ]);
  });

  it('surfaces a GraphQL error', async () => {
    mutations.sendMail.mockResolvedValue({ data: null, errors: [{ message: 'denied' }] });
    const { result } = renderHook(() => useSendMail(), { wrapper: queryWrapper() });
    act(() => result.current.mutate({ ...draft, inReplyTo: null, threadId: null }));
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(mutations.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ inReplyTo: undefined, threadId: undefined }),
    );
  });
});
