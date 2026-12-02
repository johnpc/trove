import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({
  native: true,
  status: 'authenticated',
  push: vi.fn(),
  start: vi.fn(),
  badge: vi.fn(),
  tap: null as null | ((id: string | null) => void),
  inbox: [] as { read: boolean; kept: boolean }[] | undefined,
  prefs: { notify: 'KEEPS', badge: 'KEEPS' },
  permission: 'granted',
}));
vi.mock('@ionic/react', () => ({ useIonRouter: () => ({ push: env.push }) }));
vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ status: env.status }) }));
vi.mock('../auth/nativeSocial', () => ({ isNativeShell: () => env.native }));
vi.mock('../inbox/inboxApi', () => ({ useInboxMessages: () => ({ data: env.inbox }) }));
vi.mock('./notifyStore', () => ({
  startNotifications: env.start,
  useNotify: () => ({ prefs: env.prefs, permission: env.permission }),
}));
vi.mock('./pushClient', () => ({
  onPushTap: (cb: (id: string | null) => void) => {
    env.tap = cb;
    return () => {};
  },
  setAppBadge: env.badge,
}));
import { PushBridge } from './PushBridge';

describe('PushBridge', () => {
  beforeEach(() => {
    env.native = true;
    env.status = 'authenticated';
    env.permission = 'granted';
    env.inbox = [
      { read: false, kept: true },
      { read: false, kept: false },
    ];
    for (const f of [env.push, env.start, env.badge]) f.mockReset();
    env.start.mockResolvedValue(undefined);
    env.badge.mockResolvedValue(undefined);
  });

  it('signed in on the phone: starts notifications and sets the badge to the unread keeps', () => {
    render(<PushBridge />);
    expect(env.start).toHaveBeenCalled();
    expect(env.badge).toHaveBeenCalledWith(1);
  });

  it('a tapped banner opens its message, or the inbox when it was about several', () => {
    render(<PushBridge />);
    env.tap?.('m1');
    env.tap?.(null);
    expect(env.push.mock.calls).toEqual([['/mail/m1'], ['/inbox']]);
  });

  it('signed out, or on the web: starts nothing and leaves the badge alone', () => {
    env.status = 'unauthenticated';
    render(<PushBridge />);
    env.status = 'authenticated';
    env.native = false;
    render(<PushBridge />);
    expect(env.start).not.toHaveBeenCalled();
    expect(env.badge).not.toHaveBeenCalled();
  });

  it('never touches the badge before permission: the badge plugin would put iOS’s prompt up', () => {
    env.permission = 'prompt';
    render(<PushBridge />);
    expect(env.start).toHaveBeenCalled();
    expect(env.badge).not.toHaveBeenCalled();
  });

  it('waits for the inbox before touching the badge', () => {
    env.inbox = undefined;
    render(<PushBridge />);
    expect(env.badge).not.toHaveBeenCalled();
  });
});
