import { renderHook, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { queryWrapper } from '../../test/queryWrapper';

const models = vi.hoisted(() => ({ Mailbox: { list: vi.fn() } }));
vi.mock('../../lib/dataClient', async (orig) => ({
  ...(await orig<typeof import('../../lib/dataClient')>()),
  dataClient: { models },
}));

import { listMailboxes, useMailboxes } from './mailboxApi';

describe('mailboxApi', () => {
  it('lists mailboxes alphabetically by display name', async () => {
    models.Mailbox.list.mockResolvedValue({
      data: [
        { id: '2', displayName: 'Work' },
        { id: '1', displayName: 'Personal' },
      ],
    });
    expect((await listMailboxes()).map((m) => m.displayName)).toEqual(['Personal', 'Work']);
    const { result } = renderHook(() => useMailboxes(), { wrapper: queryWrapper() });
    await waitFor(() => expect(result.current.data).toHaveLength(2));
  });
});
