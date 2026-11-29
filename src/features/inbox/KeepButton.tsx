import { IonIcon } from '@ionic/react';
import { bookmark, bookmarkOutline } from 'ionicons/icons';
import type { MouseEvent } from 'react';

/** The tap/keyboard path to Keep on an inbox row. Stops the click from
 * opening the message underneath it. */
export function KeepButton({
  kept,
  subject,
  onToggle,
}: {
  kept: boolean;
  subject: string;
  onToggle: () => void;
}) {
  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onToggle();
  };
  return (
    <button
      type="button"
      slot="end"
      className={kept ? 'row__keep row__keep--on' : 'row__keep'}
      aria-pressed={kept}
      aria-label={kept ? `Unkeep ${subject}` : `Keep ${subject}`}
      data-testid="row-keep"
      onClick={onClick}
    >
      <IonIcon icon={kept ? bookmark : bookmarkOutline} aria-hidden="true" />
    </button>
  );
}
