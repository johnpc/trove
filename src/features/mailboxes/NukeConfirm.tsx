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
      message="They leave the inbox at your mail provider and move to its archive. Undo brings back the ones Trove has loaded; the rest stay in your provider's archive, where you can find them."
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
