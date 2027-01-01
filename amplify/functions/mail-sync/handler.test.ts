import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../mail/data', () => ({ dataClient: async () => ({ client: true }) }));
vi.mock('../mail/env', () => ({ runtimeEnv: () => ({}), googleApp: () => ({ app: true }) }));
const handlers = vi.hoisted(() => ({
  ownerOf: (id: { sub: string; username: string }) => `${id.sub}::${id.username}`,
  syncAll: vi.fn(async () => [{ id: 'a' }, { id: 'b' }]),
}));
vi.mock('../mail/handlers', () => handlers);
const owned = vi.hoisted(() => ({ syncOwned: vi.fn(async () => [{ id: 'mine' }]) }));
vi.mock('../mail/syncOwned', () => owned);
const notify = vi.hoisted(() => ({
  apnsFromEnv: vi.fn(() => ({ apns: true })),
  notifyOwners: vi.fn(async () => undefined),
}));
vi.mock('../mail/notifyOwners', () => notify);

import { handler } from './handler';

describe('mail-sync handler', () => {
  beforeEach(() => vi.clearAllMocks());

  it('on the schedule: every mailbox, then the owners are told', async () => {
    expect(await handler({})).toBe(2);
    expect(handlers.syncAll).toHaveBeenCalledWith({ client: true }, { app: true });
    expect(notify.notifyOwners).toHaveBeenCalledWith(
      { client: true },
      [{ id: 'a' }, { id: 'b' }],
      { apns: true },
      expect.any(Date),
    );
    expect(owned.syncOwned).not.toHaveBeenCalled();
  });

  it('an event with no shape at all is the schedule too', async () => {
    expect(await handler(undefined as never)).toBe(2);
    expect(await handler(null as never)).toBe(2);
    expect(handlers.syncAll).toHaveBeenCalledTimes(2);
  });

  it("as syncNow: the caller's own mailboxes, right now, and no push", async () => {
    expect(await handler({ identity: { sub: 's', username: 'u' } })).toBe(1);
    expect(owned.syncOwned).toHaveBeenCalledWith({ client: true }, { app: true }, 's::u');
    expect(handlers.syncAll).not.toHaveBeenCalled();
    expect(notify.notifyOwners).not.toHaveBeenCalled();
  });
});
