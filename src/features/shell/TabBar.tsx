import { IonIcon, IonRouterLink } from '@ionic/react';
import { bookmarkOutline, personOutline } from 'ionicons/icons';
import './tabBar.css';

export type Tab = 'Mail' | 'Trove' | 'You';

const TABS: { tab: Tab; to: string; testId: string }[] = [
  { tab: 'Mail', to: '/inbox', testId: 'tab-mail' },
  { tab: 'Trove', to: '/kept', testId: 'tab-kept' },
  { tab: 'You', to: '/settings', testId: 'tab-you' },
];

/** Bottom tab bar. Mail wears the logo itself (the smiling envelope), Trove is
 * everything you've kept, You is settings and the account. Tabs switch in place
 * (routerDirection="none"): no push animation, like native tabs. */
export function TabBar({ active }: { active: Tab }) {
  return (
    <nav className="tab-bar" aria-label="Primary">
      {TABS.map(({ tab, to, testId }) => (
        <IonRouterLink
          key={tab}
          routerLink={to}
          routerDirection="none"
          className={tab === active ? 'tab-bar__tab tab-bar__tab--active' : 'tab-bar__tab'}
          aria-current={tab === active ? 'page' : undefined}
          data-testid={testId}
        >
          {tab === 'Mail' ? (
            <img className="tab-bar__logo" src="/logo.svg" alt="" width="26" height="26" />
          ) : (
            <IonIcon
              className="tab-bar__icon"
              icon={tab === 'Trove' ? bookmarkOutline : personOutline}
              aria-hidden="true"
            />
          )}
          <span className="tab-bar__label">{tab}</span>
        </IonRouterLink>
      ))}
    </nav>
  );
}
