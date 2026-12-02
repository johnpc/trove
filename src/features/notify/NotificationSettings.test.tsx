import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NotifyPrefs, PushPermission } from '../../state/notify';

const store = vi.hoisted(() => ({
  state: {
    permission: 'unknown' as PushPermission,
    prefs: { notify: 'KEEPS', badge: 'KEEPS' } as NotifyPrefs,
    token: null,
  },
  turnOn: vi.fn(),
  choose: vi.fn(),
}));
vi.mock('./notifyStore', () => ({
  useNotify: () => store.state,
  turnOnNotifications: store.turnOn,
  choosePrefs: store.choose,
}));
import { NotificationSettings } from './NotificationSettings';

const at = (permission: PushPermission) => {
  store.state = { ...store.state, permission };
  return render(<NotificationSettings />);
};

describe('NotificationSettings', () => {
  beforeEach(() => {
    store.turnOn.mockReset();
    store.choose.mockReset();
  });

  it('is absent on the web, and while permission is still being read', () => {
    expect(at('unsupported').container).toBeEmptyDOMElement();
    expect(at('unknown').container).toBeEmptyDOMElement();
  });

  it('before permission: says what it does, and asks iOS on tap', () => {
    at('prompt');
    expect(screen.getByTestId('notify-settings')).toHaveTextContent('someone you’ve written to');
    fireEvent.click(screen.getByTestId('notify-on'));
    expect(store.turnOn).toHaveBeenCalled();
  });

  it('after a denial: points to iOS Settings, the only place to undo it', () => {
    at('denied');
    expect(screen.getByTestId('notify-denied')).toHaveTextContent('iOS Settings');
    expect(screen.queryByTestId('notify-on')).toBeNull();
  });

  it('granted: both choices, keeps first, with a sentence saying what the banner choice does', () => {
    at('granted');
    expect(screen.getByTestId('notify-banners-keeps')).toHaveTextContent('Keeps');
    expect(screen.getByTestId('notify-badge-all')).toHaveTextContent('All unread');
    expect(screen.getByTestId('notify-hint')).toHaveTextContent('Everything else waits quietly');
  });
});
