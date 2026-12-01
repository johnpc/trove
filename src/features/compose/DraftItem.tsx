import { IonIcon, IonItem, IonItemOption, IonItemOptions, IonItemSliding } from '@ionic/react';
import { createOutline, trashOutline } from 'ionicons/icons';
import type { MouseEvent } from 'react';
import { formatReceived } from '../inbox/triage';
import { draftRow } from './draftRow';
import type { SavedDraft } from './draftStore';

/** One Drafts row, in the same shape as a message row: who it is to and when
 * it was put down on the top line, the subject, the first line typed. A tap
 * reopens it; the bin in the trailing lane — and a left swipe, the gesture the
 * mail lists already answer to — deletes it. */
export function DraftItem({
  d,
  href,
  selected,
  onDelete,
}: {
  d: SavedDraft;
  /** Its own page on a phone, the pane beside the list when wide. */
  href: string;
  /** Open in the pane right now. */
  selected: boolean;
  onDelete: (key: string) => void;
}) {
  const row = draftRow(d);
  const drop = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onDelete(d.key);
  };
  return (
    <IonItemSliding
      className={`row row--draft${selected ? ' row--selected' : ''}`}
      data-testid="draft-row"
      aria-current={selected ? 'true' : undefined}
    >
      <IonItem routerLink={href} detail={false} lines="full" className="row__item">
        {/* A sender's initial has no meaning here — the row is the writer's
            own unfinished message — so the avatar carries compose's pencil. */}
        <div className="row__avatar" aria-hidden="true">
          <IonIcon icon={createOutline} className="row__draft-glyph" />
        </div>
        <div className="row__label">
          <div className="row__top">
            <span className="row__from">{row.to}</span>
            <span className="row__when">
              <time className="row__time tv-muted" dateTime={d.savedAt}>
                {formatReceived(d.savedAt)}
              </time>
            </span>
          </div>
          <h3 className="row__subject">{row.subject}</h3>
          <p className="row__snippet tv-muted">{row.preview}</p>
        </div>
      </IonItem>
      {/* Over the row, not inside its link: a button nested in an anchor is
          ambiguous to the keyboard and to assistive tech (see RowActions). */}
      <button
        type="button"
        className="row__keep row__draft-bin"
        aria-label={`Delete draft ${row.subject}`}
        data-testid="draft-delete"
        onClick={drop}
      >
        <IonIcon icon={trashOutline} aria-hidden="true" />
      </button>
      <IonItemOptions side="end">
        <IonItemOption
          onClick={() => onDelete(d.key)}
          data-testid="draft-delete-option"
          className="row__option--delete"
        >
          <IonIcon slot="top" icon={trashOutline} aria-hidden="true" />
          Delete
        </IonItemOption>
      </IonItemOptions>
    </IonItemSliding>
  );
}
