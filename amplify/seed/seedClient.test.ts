import { describe, it, expect, vi } from 'vitest';

vi.mock('aws-amplify', () => ({ Amplify: { configure: vi.fn() } }));
vi.mock('aws-amplify/data', () => ({ generateClient: () => ({ models: {} }) }));
vi.mock('node:fs', () => ({
  readFileSync: (p: string) =>
    String(p).endsWith('.env.local') ? 'TEST_USERNAME=u@x\nTEST_PASSWORD=pw\n' : '{}',
  existsSync: () => true,
}));

import { clearOneModel, USER, type ClearableModel } from './seedClient';

describe('seedClient', () => {
  it('loads .env.local into the environment when the vars are unset', () => {
    expect(process.env.TEST_USERNAME).toBeDefined();
    expect(USER).toEqual({ authMode: 'userPool' });
  });

  it('clearOneModel pages through every row, skipping null rows, deleting as the user', async () => {
    const del = vi.fn().mockResolvedValue({ data: { id: 'x' } });
    const list = vi
      .fn()
      .mockResolvedValueOnce({ data: [{ id: 'a' }, null], nextToken: 't' })
      .mockResolvedValueOnce({ data: [{ id: 'b' }], nextToken: null });
    const model: ClearableModel = { list, delete: del };
    expect(await clearOneModel(model)).toBe(2);
    expect(list).toHaveBeenCalledTimes(2);
    expect(list.mock.calls[1][0].nextToken).toBe('t');
    expect(del).toHaveBeenCalledWith({ id: 'a' }, USER);
    expect(del).toHaveBeenCalledWith({ id: 'b' }, USER);
  });
});
