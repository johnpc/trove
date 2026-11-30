import { IonSegment, IonSegmentButton, IonLabel } from '@ionic/react';
import { AuthField } from '../auth/AuthField';
import { AuthShell, AuthSubmit } from '../auth/AuthShell';
import { IMAP_PRESETS, useImapForm, type PresetKey } from './useImapForm';

/** Connect an IMAP account. iCloud needs an app-specific password
 * (appleid.apple.com → Sign-In and Security → App-Specific Passwords). */
export function ConnectImap() {
  const f = useImapForm();
  return (
    <AuthShell
      title="Connect a mailbox"
      subtext="Use an app-specific password, never your main one."
    >
      <IonSegment
        value={f.preset}
        onIonChange={(e) => f.setPreset(e.detail.value as PresetKey)}
        data-testid="imap-preset"
      >
        {(Object.keys(IMAP_PRESETS) as PresetKey[]).map((k) => (
          <IonSegmentButton key={k} value={k}>
            <IonLabel>{IMAP_PRESETS[k].label}</IonLabel>
          </IonSegmentButton>
        ))}
      </IonSegment>
      <AuthField
        label="Name"
        type="text"
        autoComplete="off"
        value={f.form.displayName}
        onChange={(v) => f.set('displayName', v)}
      />
      <AuthField
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="username"
        value={f.form.username}
        onChange={(v) => f.set('username', v)}
      />
      <AuthField
        label="App-specific password"
        type="password"
        autoComplete="off"
        value={f.form.password}
        onChange={(v) => f.set('password', v)}
      />
      {f.preset === 'other' && (
        <>
          <AuthField
            label="IMAP server"
            type="text"
            autoComplete="off"
            value={f.form.host}
            onChange={(v) => f.set('host', v)}
          />
          <AuthField
            label="Port"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={String(f.form.port)}
            onChange={(v) => f.set('port', Number(v) || 993)}
          />
        </>
      )}
      <AuthSubmit
        label="Connect"
        busyLabel="Connecting…"
        busy={f.busy}
        disabled={!f.valid}
        error={f.error}
        onClick={f.submit}
      />
    </AuthShell>
  );
}
