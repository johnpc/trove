import { IonIcon } from '@ionic/react';
import { arrowUndoOutline } from 'ionicons/icons';
import type { MouseEvent } from 'react';

/** The Archive view's one action: put a message back in the inbox. Stops the
 * click from opening the message underneath it. */
export function RestoreButton({ subject, onRestore }: { subject: string; onRestore: () => void }) {
  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onRestore();
  };
  return (
    <button
      type="button"
      slot="end"
      className="row__keep row__keep--pill"
      aria-label={`Restore ${subject}`}
      data-testid="row-restore"
      onClick={onClick}
    >
      <IonIcon icon={arrowUndoOutline} aria-hidden="true" />
      <span className="row__keep-label">Restore</span>
    </button>
  );
}
