import { describe, it, expect, vi } from 'vitest';

const nuke = vi.hoisted(() => ({
  countNuke: vi.fn(async () => 7),
  runNuke: vi.fn(async () => ['a']),
}));
vi.mock('../mail/nuke', () => nuke);
const remove = vi.hoisted(() => ({ removeMailbox: vi.fn(async () => true) }));
vi.mock('../mail/removeMailbox', () => remove);
const account = vi.hoisted(() => ({ deleteAccount: vi.fn(async () => true) }));
vi.mock('../mail/deleteAccount', () => account);
vi.mock('../mail/data', () => ({ dataClient: async () => ({}) }));
vi.mock('../mail/env', () => ({ runtimeEnv: () => ({}), googleApp: () => ({}) }));
vi.mock('../mail/handlers', () => ({ ownerOf: () => 'me' }));
const provider = vi.hoisted(() => ({ providerOf: vi.fn(async () => null) }));
vi.mock('../mail/mailboxProvider', () => provider);

import { fieldOf, handler, type NukeEvent } from './handler';

const base: NukeEvent = {
  arguments: { mailboxId: 'mb', before: '2026-11-23T00:00:00Z' },
  identity: { sub: 's', username: 'u' },
};

describe('nuke handler', () => {
  it('reads the field from where AppSync puts it, top level first', () => {
    expect(fieldOf({ ...base, fieldName: 'nukeMailbox' })).toBe('nukeMailbox');
    expect(fieldOf({ ...base, info: { fieldName: 'countNuke' } })).toBe('countNuke');
    expect(fieldOf(base)).toBeUndefined();
  });

  it('archives ONLY when the field is nukeMailbox; every other shape counts', async () => {
    expect(await handler({ ...base, fieldName: 'nukeMailbox' })).toEqual(['a']);
    expect(await handler({ ...base, fieldName: 'countNuke' })).toBe(7);
    expect(await handler(base)).toBe(7);
    expect(nuke.runNuke).toHaveBeenCalledTimes(1);
  });

  it('removes without ever building a provider (the credentials may be the problem)', async () => {
    provider.providerOf.mockClear();
    expect(await handler({ ...base, fieldName: 'removeMailbox' })).toBe(true);
    expect(remove.removeMailbox).toHaveBeenCalledWith({}, 'me', 'mb');
    expect(provider.providerOf).not.toHaveBeenCalled();
  });

  it('deletes the account from the caller alone: no mailbox, no provider', async () => {
    provider.providerOf.mockClear();
    const event: NukeEvent = { arguments: {}, identity: base.identity, fieldName: 'deleteAccount' };
    expect(await handler(event)).toBe(true);
    expect(account.deleteAccount).toHaveBeenCalledWith({}, 'me');
    expect(provider.providerOf).not.toHaveBeenCalled();
  });
});
