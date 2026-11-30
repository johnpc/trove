import { IonIcon } from '@ionic/react';
import { bookmark, bookmarkOutline } from 'ionicons/icons';
import type { MouseEvent } from 'react';

/** The tap/keyboard path to Keep on an inbox row. Stops the click from
 * opening the message underneath it. */
export function KeepButton({
  kept,
  subject,
  onToggle,
  prominent = false,
}: {
  kept: boolean;
  subject: string;
  onToggle: () => void;
  /** On a seen row the button reads "Keep" in full: it is the one decision left. */
  prominent?: boolean;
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
      className={`row__keep${kept ? ' row__keep--on' : ''}${prominent ? ' row__keep--pill' : ''}`}
      aria-pressed={kept}
      aria-label={kept ? `Unkeep ${subject}` : `Keep ${subject}`}
      data-testid="row-keep"
      onClick={onClick}
    >
      <IonIcon icon={kept ? bookmark : bookmarkOutline} aria-hidden="true" />
      {prominent && <span className="row__keep-label">Keep</span>}
    </button>
  );
}
