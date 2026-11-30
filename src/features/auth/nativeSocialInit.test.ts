import { describe, it, expect, vi } from 'vitest';

const plugin = vi.hoisted(() => ({ initialize: vi.fn(), login: vi.fn() }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }));
vi.mock('@capgo/capacitor-social-login', () => ({ SocialLogin: plugin }));

import { nativeIdentity } from './nativeSocial';

const jwt = (email: string) => `h.${btoa(JSON.stringify({ email }))}.s`;

/** Its own file: the module remembers its init per Google mode, so this needs
 * a module whose very first initialize is the failing one. */
describe('nativeSocial init failure', () => {
  it('forgets a failed initialize so the next attempt configures the plugin again', async () => {
    plugin.initialize.mockRejectedValueOnce(new Error('plugin missing'));
    plugin.initialize.mockResolvedValue(undefined);
    plugin.login.mockResolvedValue({ provider: 'apple', result: { idToken: jwt('me@x.io') } });
    await expect(nativeIdentity('Apple')).rejects.toThrow('plugin missing');
    await expect(nativeIdentity('Apple')).resolves.toMatchObject({ email: 'me@x.io' });
    expect(plugin.initialize).toHaveBeenCalledTimes(2);
  });
});
