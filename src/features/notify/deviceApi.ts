import { dataClient, unwrap } from '../../lib/dataClient';
import type { NotifyPrefs } from '../../state/notify';

/** This device's row on the server: its APNs token is the id, so registering
 * again (a new launch, a changed preference) is an update, never a duplicate. */
export async function saveDevice(token: string, prefs: NotifyPrefs): Promise<void> {
  const existing = unwrap(await dataClient.models.PushDevice.get({ id: token }));
  if (existing) unwrap(await dataClient.models.PushDevice.update({ id: token, ...prefs }));
  else
    unwrap(
      await dataClient.models.PushDevice.create({ id: token, token, platform: 'IOS', ...prefs }),
    );
}

/** Signing out: this phone stops being told about that person's mail. */
export async function forgetDevice(token: string): Promise<void> {
  await dataClient.models.PushDevice.delete({ id: token });
}
