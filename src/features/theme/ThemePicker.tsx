import { IonSegment, IonSegmentButton, IonLabel } from '@ionic/react';
import { pickPreference, type ThemePreference } from './themeStore';
import { useTheme } from './useTheme';

const OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

/** Light / Dark / System segmented control bound to the theme preference. */
export function ThemePicker() {
  const { preference, setPreference } = useTheme();
  return (
    <IonSegment
      value={preference}
      data-testid="theme-picker"
      aria-label="Appearance"
      onIonChange={(e) => {
        const next = pickPreference(e.detail.value);
        if (next) setPreference(next);
      }}
    >
      {OPTIONS.map((o) => (
        <IonSegmentButton key={o.value} value={o.value} data-testid={`theme-${o.value}`}>
          <IonLabel>{o.label}</IonLabel>
        </IonSegmentButton>
      ))}
    </IonSegment>
  );
}
