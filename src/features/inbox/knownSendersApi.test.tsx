import { renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { queryWrapper } from '../../test/queryWrapper';

const models = vi.hoisted(() => ({ KnownSender: { list: vi.fn() } }));
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { models },
}));

import { listKnownAddresses, useKnownAddresses } from './knownSendersApi';

describe('knownSendersApi', () => {
  beforeEach(() => vi.clearAllMocks());

  it('collects lower-cased addresses across pages', async () => {
    models.KnownSender.list
      .mockResolvedValueOnce({ data: [{ address: 'Mom@Family.demo' }], nextToken: 'n' })
      .mockResolvedValueOnce({ data: [{ address: 'sam@x.demo' }], nextToken: null });
    const out = await listKnownAddresses();
    expect([...out]).toEqual(['mom@family.demo', 'sam@x.demo']);
    expect(models.KnownSender.list.mock.calls[1][0].nextToken).toBe('n');
  });

  it('useKnownAddresses is empty until loaded, then fills', async () => {
    models.KnownSender.list.mockResolvedValue({ data: [{ address: 'a@b.c' }], nextToken: null });
    const { result } = renderHook(() => useKnownAddresses(), { wrapper: queryWrapper() });
    expect(result.current.size).toBe(0);
    await waitFor(() => expect(result.current.has('a@b.c')).toBe(true));
  });
});
