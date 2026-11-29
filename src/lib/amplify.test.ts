import { describe, it, expect, vi } from 'vitest';

const configure = vi.hoisted(() => vi.fn());
const getConfig = vi.hoisted(() =>
  vi.fn(() => ({ Auth: { Cognito: { userPoolId: 'p', userPoolClientId: 'c' } } })),
);
vi.mock('aws-amplify', () => ({ Amplify: { configure, getConfig } }));
vi.mock('../../amplify_outputs.json', () => ({
  default: { version: '1', custom: { cognitoEndpoint: 'http://127.0.0.1:8097/cognito' } },
}));

describe('amplify bootstrap', () => {
  it('configures Amplify from the outputs, then applies a custom Cognito endpoint', async () => {
    const mod = await import('./amplify');
    expect(configure).toHaveBeenNthCalledWith(1, expect.objectContaining({ version: '1' }));
    expect(configure).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        Auth: {
          Cognito: expect.objectContaining({ userPoolEndpoint: 'http://127.0.0.1:8097/cognito' }),
        },
      }),
    );
    expect(mod.outputs).toMatchObject({ version: '1' });
  });
});
