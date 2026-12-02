import { useSyncExternalStore } from 'react';
import {
  recallPrefs,
  rememberPrefs,
  type NotifyPrefs,
  type PushPermission,
} from '../../state/notify';
import { forgetDevice, saveDevice } from './deviceApi';
import { askPermission, deviceToken, permissionState } from './pushClient';

/** One notifications state for the app process, shared by Settings and the
 * launch-time hook: the OS permission, this device's prefs, its token. */
interface NotifyState {
  permission: PushPermission;
  prefs: NotifyPrefs;
  token: string | null;
}

let state: NotifyState = { permission: 'unknown', prefs: recallPrefs(), token: null };
const listeners = new Set<() => void>();
const set = (patch: Partial<NotifyState>) => {
  state = { ...state, ...patch };
  for (const l of listeners) l();
};

/** With permission: get the token and tell the server what this phone wants. */
async function register(): Promise<void> {
  const token = state.token ?? (await deviceToken());
  set({ token });
  await saveDevice(token, state.prefs);
}

/** At launch, signed in: where does permission stand? If granted, register. */
export async function startNotifications(): Promise<void> {
  const permission = await permissionState();
  set({ permission });
  if (permission === 'granted') await register();
}

/** The Settings switch: iOS asks once; a yes registers this phone. */
export async function turnOnNotifications(): Promise<PushPermission> {
  const permission = await askPermission();
  set({ permission });
  if (permission === 'granted') await register();
  return permission;
}

export async function choosePrefs(prefs: NotifyPrefs): Promise<void> {
  rememberPrefs(prefs);
  set({ prefs });
  if (state.token) await saveDevice(state.token, prefs);
}

/** Before signing out: this phone stops hearing about that person's mail. */
export async function stopNotifications(): Promise<void> {
  if (state.token) await forgetDevice(state.token).catch(() => undefined);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const useNotify = (): NotifyState =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
