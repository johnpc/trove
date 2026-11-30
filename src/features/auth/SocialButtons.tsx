import { IonIcon } from '@ionic/react';
import { logoApple, logoGoogle } from 'ionicons/icons';
import type { SocialProvider } from '../../lib/providers';
import './auth.css';

const ICON: Record<SocialProvider, string> = { Apple: logoApple, Google: logoGoogle };

interface Props {
  providers: SocialProvider[];
  busy: boolean;
  error: string | null;
  onPick: (provider: SocialProvider) => void;
  /** Shown under the buttons when there is also an email form below. */
  divider?: boolean;
}

/** One "Continue with …" button per configured provider. Renders nothing when
 * the backend has none, so the fake backend and bare sandboxes stay honest. */
export function SocialButtons({ providers, busy, error, onPick, divider = false }: Props) {
  if (providers.length === 0) return null;
  return (
    <div className="social" data-testid="social-buttons">
      {providers.map((p) => (
        <button
          key={p}
          type="button"
          className={`social__btn social__btn--${p.toLowerCase()}`}
          disabled={busy}
          onClick={() => onPick(p)}
          data-testid={`social-${p}`}
        >
          <IonIcon icon={ICON[p]} aria-hidden="true" />
          Continue with {p}
        </button>
      ))}
      {error && (
        <p className="auth__error" role="alert">
          {error}
        </p>
      )}
      {divider && <p className="social__divider tv-muted">or with email</p>}
    </div>
  );
}
