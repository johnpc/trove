import { beforeEach, describe, expect, it, vi } from 'vitest';

/** What the plugin's listeners are handed, in the three events used here. */
interface PluginEvent {
  value?: string;
  error?: string;
  notification?: { data?: { messageId?: string } };
}

const plugin = vi.hoisted(() => ({
  native: true,
  listeners: {} as Record<string, (x: PluginEvent) => void>,
  check: vi.fn(),
  request: vi.fn(),
  register: vi.fn(),
  set: vi.fn(),
  clear: vi.fn(),
  remove: vi.fn(),
}));
vi.mock('../auth/nativeSocial', () => ({ isNativeShell: () => plugin.native }));
vi.mock('@capacitor/push-notifications', () => ({
  PushNotifications: {
    checkPermissions: plugin.check,
    requestPermissions: plugin.request,
    register: plugin.register,
    addListener: (name: string, cb: (x: PluginEvent) => void) => {
      plugin.listeners[name] = cb;
      return Promise.resolve({ remove: plugin.remove });
    },
  },
}));
vi.mock('@capawesome/capacitor-badge', () => ({ Badge: { set: plugin.set, clear: plugin.clear } }));
import { askPermission, deviceToken, onPushTap, permissionState, setAppBadge } from './pushClient';

describe('pushClient', () => {
  beforeEach(() => {
    plugin.native = true;
    for (const f of [
      plugin.check,
      plugin.request,
      plugin.register,
      plugin.set,
      plugin.clear,
      plugin.remove,
    ])
      f.mockReset();
  });

  it('is inert on the web', async () => {
    plugin.native = false;
    expect(await permissionState()).toBe('unsupported');
    expect(await askPermission()).toBe('unsupported');
    await setAppBadge(3);
    expect(plugin.set).not.toHaveBeenCalled();
    expect(typeof onPushTap(() => {})).toBe('function');
  });

  it('reads and asks for permission in iOS terms', async () => {
    plugin.check.mockResolvedValue({ receive: 'prompt-with-rationale' });
    expect(await permissionState()).toBe('prompt');
    plugin.request.mockResolvedValue({ receive: 'granted' });
    expect(await askPermission()).toBe('granted');
    plugin.check.mockResolvedValue({ receive: 'denied' });
    expect(await permissionState()).toBe('denied');
  });

  it('hands back the token the registration answers with', async () => {
    plugin.register.mockImplementation(async () => plugin.listeners.registration({ value: 'tok' }));
    expect(await deviceToken()).toBe('tok');
    plugin.register.mockImplementation(async () =>
      plugin.listeners.registrationError({ error: 'no entitlement' }),
    );
    await expect(deviceToken()).rejects.toThrow('no entitlement');
  });

  it('a tap names the message it was about, or none', async () => {
    const open = vi.fn();
    const stop = onPushTap(open);
    plugin.listeners.pushNotificationActionPerformed({
      notification: { data: { messageId: 'm1' } },
    });
    plugin.listeners.pushNotificationActionPerformed({ notification: { data: {} } });
    expect(open.mock.calls).toEqual([['m1'], [null]]);
    stop();
    await Promise.resolve();
    expect(plugin.remove).toHaveBeenCalled();
  });

  it('sets the icon number, and clears it at zero', async () => {
    await setAppBadge(4);
    expect(plugin.set).toHaveBeenCalledWith({ count: 4 });
    await setAppBadge(0);
    expect(plugin.clear).toHaveBeenCalled();
  });
});
