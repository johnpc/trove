import { describe, it, expect, vi } from 'vitest';

vi.mock('aws-amplify', () => ({ Amplify: { configure: vi.fn() } }));
vi.mock('aws-amplify/data', () => ({ generateClient: () => ({ models: {} }) }));
vi.mock('node:fs', () => ({
  readFileSync: (p: string) =>
    String(p).endsWith('.env.local') ? 'TEST_USERNAME=u@x\nTEST_PASSWORD=pw\n' : '{}',
  existsSync: () => true,
}));

import { USER } from './seedClient';

describe('seedClient', () => {
  it('loads .env.local into the environment when the vars are unset', () => {
    expect(process.env.TEST_USERNAME).toBeDefined();
    expect(USER).toEqual({ authMode: 'userPool' });
  });
});
