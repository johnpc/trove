import { IonIcon } from '@ionic/react';
import { archiveOutline } from 'ionicons/icons';
import type { MouseEvent } from 'react';

/** An Archive button over the timestamp, shown when the row is hovered,
 * focused, or open in the pane (the mail-client convention) — and always in the
 * accessibility tree, so archiving one message never depends on a swipe or a
 * pointer. Stops the click from opening the message underneath it. */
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
