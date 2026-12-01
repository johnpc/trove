import { IonIcon, IonLabel, IonSegment, IonSegmentButton } from '@ionic/react';
import { funnel } from 'ionicons/icons';
import { KINDS, pickedKind, type Kind } from './kinds';

const ORDER = Object.keys(KINDS) as Kind[];

/** Beside a sidebar: the list's filter, always on screen over the list column.
 * It used to exist only on a phone (in the bottom bar's sheet) while `?f=`
 * still filtered at every width — so a filtered link opened on a laptop
 * showed 4 of 14 messages with nothing on screen to say why. */
export function KindSegment({ kind, onKind }: { kind: Kind; onKind: (k: Kind) => void }) {
  return (
    <IonSegment
      className="inbox__kinds"
      value={kind}
      aria-label="Show"
      onIonChange={(e) => onKind(pickedKind(e.detail.value))}
      data-testid="list-kinds"
    >
      {ORDER.map((k) => (
        <IonSegmentButton key={k} value={k} data-testid={`kind-${k}`}>
          <IonLabel>{KINDS[k]}</IonLabel>
        </IonSegmentButton>
      ))}
    </IonSegment>
  );
}

/** On a phone the filter lives in the bottom bar's sheet, out of sight once
 * chosen: while one is on, the list says so under its header, with the way back. */
export function KindNote({ kind, onKind }: { kind: Kind; onKind: (k: Kind) => void }) {
  if (kind === 'all') return null;
  return (
    <p className="offline-note kind-note" role="status" data-testid="kind-note">
      <IonIcon icon={funnel} aria-hidden="true" />
      <span>Showing {KINDS[kind].toLowerCase()} only</span>
      <button
        type="button"
        className="kind-note__all"
        onClick={() => onKind('all')}
        data-testid="kind-note-all"
      >
        Show all
      </button>
    </p>
  );
}
