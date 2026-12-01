import { describe, it, expect, vi } from 'vitest';

const nuke = vi.hoisted(() => ({
  countNuke: vi.fn(async () => 7),
  runNuke: vi.fn(async () => ['a']),
}));
vi.mock('../mail/nuke', () => nuke);
vi.mock('../mail/data', () => ({ dataClient: async () => ({}) }));
vi.mock('../mail/env', () => ({ runtimeEnv: () => ({}), googleApp: () => ({}) }));
vi.mock('../mail/handlers', () => ({ ownerOf: () => 'me' }));
vi.mock('../mail/mailboxProvider', () => ({ providerOf: async () => null }));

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
});
