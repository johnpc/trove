import { IonIcon, IonItemOption, IonItemOptions } from '@ionic/react';
import { archiveOutline } from 'ionicons/icons';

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

/** Swipe left reveals Archive. */
export function EndOptions({ onArchive }: { onArchive: () => void }) {
  return (
    <IonItemOptions side="end">
      <IonItemOption onClick={onArchive} data-testid="row-archive-option">
        <IonIcon slot="top" icon={archiveOutline} aria-hidden="true" />
        Archive
      </IonItemOption>
    </IonItemOptions>
  );
}
