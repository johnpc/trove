import { Badge } from '@capawesome/capacitor-badge';
import { PushNotifications } from '@capacitor/push-notifications';
import type { PushPermission } from '../../state/notify';
import { isNativeShell } from '../auth/nativeSocial';

/** The native side of notifications, behind four calls. On the web every one
 * is inert: there is no push there (iOS only delivers web push to apps added
 * to the home screen, and Trove's phone app is the native one). */

const asPermission = (receive: string): PushPermission =>
  receive === 'granted' ? 'granted' : receive === 'denied' ? 'denied' : 'prompt';

export async function permissionState(): Promise<PushPermission> {
  if (!isNativeShell()) return 'unsupported';
  return asPermission((await PushNotifications.checkPermissions()).receive);
}

/** iOS's own prompt, once; after a denial only iOS Settings can change it. */
export async function askPermission(): Promise<PushPermission> {
  if (!isNativeShell()) return 'unsupported';
  return asPermission((await PushNotifications.requestPermissions()).receive);
}

/** This device's APNs token. The listeners go on before register(), or a fast
 * answer could arrive with nobody listening. */
export async function deviceToken(): Promise<string> {
  const token = new Promise<string>((resolve, reject) => {
    void PushNotifications.addListener('registration', (t) => resolve(t.value));
    void PushNotifications.addListener('registrationError', (e) => reject(new Error(e.error)));
  });
  await PushNotifications.register();
  return token;
}

/** A banner was tapped: the message it is about, if it is about one. */
export function onPushTap(open: (messageId: string | null) => void): () => void {
  if (!isNativeShell()) return () => {};
  const handle = PushNotifications.addListener('pushNotificationActionPerformed', (a) => {
    const id = (a.notification.data as { messageId?: string } | undefined)?.messageId;
    open(typeof id === 'string' && id ? id : null);
  });
  return () => void handle.then((h) => h.remove());
}

/** The app icon's number (0 clears it). */
export async function setAppBadge(count: number): Promise<void> {
  if (!isNativeShell()) return;
  if (count > 0) await Badge.set({ count });
  else await Badge.clear();
}
