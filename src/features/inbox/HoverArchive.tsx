import { IonIcon } from '@ionic/react';
import { archiveOutline } from 'ionicons/icons';
import type { MouseEvent } from 'react';

/** Pointer screens: an Archive button that appears over the timestamp when the
 * row is hovered or focused (the mail-client convention), so archiving one
 * message never depends on swiping a row with a mouse. Stops the click from
 * opening the message underneath it. */
export function HoverArchive({ subject, onArchive }: { subject: string; onArchive: () => void }) {
  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onArchive();
  };
  return (
    <button
      type="button"
      className="row__hover"
      aria-label={`Archive ${subject}`}
      data-testid="row-hover-archive"
      onClick={onClick}
    >
      <IonIcon icon={archiveOutline} aria-hidden="true" />
    </button>
  );
}
