import { IonIcon } from '@ionic/react';
import { bookmarkOutline, personOutline } from 'ionicons/icons';
import { Link } from 'react-router-dom';
import './tabBar.css';

export type Tab = 'Mail' | 'Trove' | 'You';

/** Bottom tab bar. Mail wears the logo itself (the smiling envelope), Trove is
 * everything you've kept, You is settings and the account. */
export function TabBar({ active }: { active: Tab }) {
  const cls = (tab: Tab) => (tab === active ? 'tab-bar__tab tab-bar__tab--active' : 'tab-bar__tab');
  const current = (tab: Tab) => (tab === active ? 'page' : undefined);
  return (
    <nav className="tab-bar" aria-label="Primary">
      <Link
        to="/inbox"
        className={cls('Mail')}
        aria-current={current('Mail')}
        data-testid="tab-mail"
      >
        <img className="tab-bar__logo" src="/logo.svg" alt="" width="26" height="26" />
        <span className="tab-bar__label">Mail</span>
      </Link>
      <Link
        to="/kept"
        className={cls('Trove')}
        aria-current={current('Trove')}
        data-testid="tab-kept"
      >
        <IonIcon className="tab-bar__icon" icon={bookmarkOutline} aria-hidden="true" />
        <span className="tab-bar__label">Trove</span>
      </Link>
      <Link
        to="/settings"
        className={cls('You')}
        aria-current={current('You')}
        data-testid="tab-you"
      >
        <IonIcon className="tab-bar__icon" icon={personOutline} aria-hidden="true" />
        <span className="tab-bar__label">You</span>
      </Link>
    </nav>
  );
}
