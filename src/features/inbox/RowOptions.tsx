import { IonItemOption, IonItemOptions } from '@ionic/react';

/** Swipe right reveals Keep/Unkeep (or Restore in the Archive view). */
export function StartOptions({
  archived,
  kept,
  onRestore,
  onToggleKept,
}: {
  archived: boolean;
  kept: boolean;
  onRestore: () => void;
  onToggleKept: () => void;
}) {
  return (
    <IonItemOptions side="start">
      {archived ? (
        <IonItemOption color="tertiary" onClick={onRestore} data-testid="row-restore-option">
          Restore
        </IonItemOption>
      ) : (
        <IonItemOption color="tertiary" onClick={onToggleKept} data-testid="row-keep-option">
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
      <IonItemOption color="success" onClick={onArchive} data-testid="row-archive-option">
        Archive
      </IonItemOption>
    </IonItemOptions>
  );
}
