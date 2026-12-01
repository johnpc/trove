import { IonButton, IonButtons } from '@ionic/react';
import { RefreshButton } from './RefreshButton';
import type { Selection } from './useSelection';

/** The header's own two words while a list is being edited: "All" / "None" at
 * the left, "Done" at the right. Outside select mode, one "Edit". */
export function EditStart({ selection }: { selection: Selection }) {
  if (!selection.active) return null;
  return (
    <IonButtons slot="start">
      <IonButton fill="clear" onClick={selection.all} data-testid="select-all">
        {selection.allChosen ? 'None' : 'All'}
      </IonButton>
    </IonButtons>
  );
}

export function EditEnd({
  selection,
  refresh,
}: {
  selection: Selection;
  /** Shown beside Edit where the list has no pull-down (from 768px up). */
  refresh?: { fetching: boolean; onRefresh: () => void };
}) {
  return (
    <IonButtons slot="end">
      {refresh && !selection.active && (
        <RefreshButton fetching={refresh.fetching} onRefresh={refresh.onRefresh} />
      )}
      <IonButton
        fill="clear"
        onClick={selection.active ? selection.done : selection.edit}
        data-testid={selection.active ? 'select-done' : 'select-edit'}
      >
        {selection.active ? 'Done' : 'Edit'}
      </IonButton>
    </IonButtons>
  );
}
