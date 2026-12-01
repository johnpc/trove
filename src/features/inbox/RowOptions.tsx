import { IonIcon, IonItemOption, IonItemOptions } from '@ionic/react';
import { archiveOutline, mailOpenOutline, mailOutline } from 'ionicons/icons';

/** Swipe right reveals Keep/Unkeep (or Restore in the Archive view). */
export function StartOptions({
  archived,
  kept,
  onRestore,
  onToggleKept,
  restoreLabel = 'Restore',
}: {
  archived: boolean;
  kept: boolean;
  onRestore: () => void;
  onToggleKept: () => void;
  restoreLabel?: string;
}) {
  return (
    <IonItemOptions side="start">
      {archived ? (
        <IonItemOption onClick={onRestore} data-testid="row-restore-option">
          {restoreLabel}
        </IonItemOption>
      ) : (
        <IonItemOption onClick={onToggleKept} data-testid="row-keep-option">
          {kept ? 'Unkeep' : 'Keep'}
        </IonItemOption>
      )}
    </IonItemOptions>
  );
}

/** Swipe left reveals Archive, and — as Mail's left swipe also offers — the
 * read state. Archive sits at the far edge, where the thumb lands on a long
 * swipe, so a full swipe still archives and nothing else can be hit by accident. */
export function EndOptions({
  onArchive,
  read,
  onToggleRead,
}: {
  onArchive: () => void;
  read: boolean;
  onToggleRead: () => void;
}) {
  return (
    <IonItemOptions side="end">
      <IonItemOption
        className="row__option--quiet"
        onClick={onToggleRead}
        data-testid="row-read-option"
      >
        <IonIcon slot="top" icon={read ? mailOutline : mailOpenOutline} aria-hidden="true" />
        {read ? 'Unread' : 'Read'}
      </IonItemOption>
      <IonItemOption onClick={onArchive} data-testid="row-archive-option">
        <IonIcon slot="top" icon={archiveOutline} aria-hidden="true" />
        Archive
      </IonItemOption>
    </IonItemOptions>
  );
}
