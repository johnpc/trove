import { Clipboard } from '@capacitor/clipboard';
import { showToast } from '../shell/toastBus';

/** Put one address on the clipboard and say so. The native plugin, not
 * `navigator.clipboard`, which the iOS web view can refuse. */
export async function copyAddress(address: string): Promise<void> {
  try {
    await Clipboard.write({ string: address });
    showToast(`Copied ${address}`, undefined, 2500);
  } catch {
    showToast("Couldn't copy the address", undefined, 3500);
  }
}
