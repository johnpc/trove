import { IonRefresher, IonRefresherContent } from '@ionic/react';
import { settleRefresh } from './settleRefresh';

/** Mail's pull-down on the phone list. */
export function PullToRefresh({ onRefresh }: { onRefresh: () => Promise<void> }) {
  return (
    <IonRefresher
      slot="fixed"
      onIonRefresh={(e) => void settleRefresh(onRefresh, () => e.detail.complete())}
      data-testid="pull-to-refresh"
    >
      <IonRefresherContent />
    </IonRefresher>
  );
}
