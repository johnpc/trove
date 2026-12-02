import { IonButton, IonLabel, IonListHeader, IonSegment, IonSegmentButton } from '@ionic/react';
import type { NotifyMode } from '../../state/notify';
import { BADGE_CHOICES, BANNER_CHOICES, bannerHint, pickedMode } from './notifyCopy';
import { choosePrefs, turnOnNotifications, useNotify } from './notifyStore';

/** Settings → Notifications: on the phone app only (the web has no push). */
export function NotificationSettings() {
  const { permission, prefs } = useNotify();
  if (permission === 'unsupported' || permission === 'unknown') return null;
  return (
    <>
      <IonListHeader>Notifications</IonListHeader>
      <div className="settings__block" data-testid="notify-settings">
        {permission === 'granted' ? (
          <>
            <Choice
              label="Banners"
              value={prefs.notify}
              choices={BANNER_CHOICES}
              onPick={(notify) => void choosePrefs({ ...prefs, notify })}
              testId="notify-banners"
            />
            <p className="tv-muted settings__hint" data-testid="notify-hint">
              {bannerHint(prefs.notify)}
            </p>
            <Choice
              label="Badge"
              value={prefs.badge}
              choices={BADGE_CHOICES}
              onPick={(badge) => void choosePrefs({ ...prefs, badge })}
              testId="notify-badge"
            />
          </>
        ) : permission === 'denied' ? (
          <p className="tv-muted settings__hint" data-testid="notify-denied">
            Notifications are off for Trove. Turn them on in iOS Settings → Trove → Notifications.
          </p>
        ) : (
          <>
            <p className="tv-muted settings__hint">
              Get a banner when someone you’ve written to sends mail. Newsletters and the rest wait
              quietly.
            </p>
            <IonButton
              expand="block"
              onClick={() => void turnOnNotifications()}
              data-testid="notify-on"
            >
              Turn on notifications
            </IonButton>
          </>
        )}
      </div>
    </>
  );
}

function Choice({
  label,
  value,
  choices,
  onPick,
  testId,
}: {
  label: string;
  value: NotifyMode;
  choices: readonly [NotifyMode, string][];
  onPick: (m: NotifyMode) => void;
  testId: string;
}) {
  return (
    <div className="settings__choice">
      <p className="settings__choice-label" id={`${testId}-label`}>
        {label}
      </p>
      <IonSegment
        value={value}
        aria-labelledby={`${testId}-label`}
        onIonChange={(e) => onPick(pickedMode(e.detail.value))}
        data-testid={testId}
      >
        {choices.map(([mode, words]) => (
          <IonSegmentButton key={mode} value={mode} data-testid={`${testId}-${mode.toLowerCase()}`}>
            <IonLabel>{words}</IonLabel>
          </IonSegmentButton>
        ))}
      </IonSegment>
    </div>
  );
}
