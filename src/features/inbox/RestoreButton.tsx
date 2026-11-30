import { IonIcon } from '@ionic/react';
import { arrowUndoOutline } from 'ionicons/icons';
import type { MouseEvent } from 'react';

/** The one action on a row that is out of the inbox (archived or filed): put
 * it back. Stops the click from opening the message underneath it. */
export function RestoreButton({
  subject,
  onRestore,
  label = 'Restore',
}: {
  subject: string;
  onRestore: () => void;
  label?: string;
}) {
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
      aria-label={`${label}: ${subject}`}
      data-testid="row-restore"
      onClick={onClick}
    >
      <IonIcon icon={arrowUndoOutline} aria-hidden="true" />
      <span className="row__keep-label">{label}</span>
    </button>
  );
}
