import { describe, it, expect, vi } from 'vitest';

const configure = vi.hoisted(() => vi.fn());
vi.mock('aws-amplify', () => ({ Amplify: { configure, getConfig: vi.fn() } }));
vi.mock('../../amplify_outputs.json', () => ({ default: { version: '1' } }));

describe('amplify bootstrap without an endpoint override', () => {
  it('configures exactly once from the real outputs', async () => {
    await import('./amplify');
    expect(configure).toHaveBeenCalledTimes(1);
    expect(configure).toHaveBeenCalledWith({ version: '1' });
  });
});
