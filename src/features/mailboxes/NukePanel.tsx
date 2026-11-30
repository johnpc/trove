import { IonButton, IonLabel, IonList, IonSegment, IonSegmentButton } from '@ionic/react';
import type { NukePreset } from '../../state/nuke';
import { NukeConfirm } from './NukeConfirm';
import { nukeButtonLabel, nukeDoneLabel, nukePreview, NUKE_PRESETS } from './nukeRange';
import type { useNuke } from './useNuke';

/** The local calendar day, for the date input's cap. */
const today = () => {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${String(d.getDate()).padStart(2, '0')}`;
};

/** "Archive everything older than…": a preset or a date, a live, truthful
 * line about what it would take, one confirmation, and the result. Renders
 * only; the hook and the nuke machine decide. */
export function NukePanel({ nuke }: { nuke: ReturnType<typeof useNuke> }) {
  const { state, cutoff, summary, count } = nuke;
  const running = state.status === 'running';
  const ready = !!cutoff && !!summary && count > 0 && !running;
  return (
    <IonList inset className="nuke" data-testid="nuke-panel">
      <p className="nuke__lead" id="nuke-lead">
        Archive everything in this mailbox older than
      </p>
      <IonSegment
        value={state.preset}
        disabled={running}
        aria-labelledby="nuke-lead"
        onIonChange={(e) => nuke.setPreset(e.detail.value as NukePreset)}
        data-testid="nuke-preset"
      >
        {NUKE_PRESETS.map((p) => (
          <IonSegmentButton key={p.key} value={p.key} data-testid={`nuke-preset-${p.key}`}>
            <IonLabel>{p.label}</IonLabel>
          </IonSegmentButton>
        ))}
      </IonSegment>
      {state.preset === 'date' && (
        <label className="nuke__date">
          <span>Before</span>
          <input
            type="date"
            value={state.date ?? ''}
            max={today()}
            disabled={running}
            onChange={(e) => nuke.setDate(e.target.value || null)}
            data-testid="nuke-date"
          />
        </label>
      )}
      {state.status === 'done' ? (
        <p className="nuke__done" data-testid="nuke-done">
          {nukeDoneLabel(state.archived)}. They are in the Archive if you need one back.
        </p>
      ) : (
        <>
          <p className="nuke__preview" data-testid="nuke-preview">
            {nukePreview(state.preset, cutoff, summary)}
          </p>
          <IonButton expand="block" disabled={!ready} onClick={nuke.ask} data-testid="nuke-run">
            {running ? 'Archiving…' : nukeButtonLabel(count)}
          </IonButton>
        </>
      )}
      {state.status === 'failed' && (
        <p className="auth__error" role="alert" data-testid="nuke-error">
          {state.error}
        </p>
      )}
      <NukeConfirm
        open={state.status === 'confirming'}
        count={count}
        onCancel={nuke.cancel}
        onConfirm={nuke.confirm}
      />
    </IonList>
  );
}
