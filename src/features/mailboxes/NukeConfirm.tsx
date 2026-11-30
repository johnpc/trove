import { IonAlert } from '@ionic/react';
import { nukeButtonLabel } from './nukeRange';

/** The one confirmation before a clean-up runs. Dismissing it any way but the
 * destructive button is a cancel. */
export function NukeConfirm({
  open,
  count,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  count: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <IonAlert
      isOpen={open}
      header={`${nukeButtonLabel(count)}?`}
      message="They move to the Archive and leave your provider's inbox on the next sync. You can restore any of them later."
      buttons={[
        { text: 'Cancel', role: 'cancel', handler: onCancel },
        { text: 'Archive', role: 'destructive', handler: onConfirm },
      ]}
      onDidDismiss={(e) => {
        if (e.detail.role !== 'destructive') onCancel();
      }}
    />
  );
}
