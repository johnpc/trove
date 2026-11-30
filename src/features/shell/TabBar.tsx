import { IonIcon, IonRouterLink } from '@ionic/react';
import { person, personOutline } from 'ionicons/icons';
import { LogoMark } from './LogoMark';
import { Sidebar } from './Sidebar';
import './tabBar.css';

export type Tab = 'Mail' | 'You';

const TABS: { tab: Tab; to: string; testId: string }[] = [
  { tab: 'Mail', to: '/inbox', testId: 'tab-mail' },
  { tab: 'You', to: '/settings', testId: 'tab-you' },
];

/** Filled glyph when active, outline otherwise — same rule as the Mail logo. */
const glyph = (_tab: Tab, active: boolean) => (active ? person : personOutline);

/** Bottom tab bar. Mail wears the logo itself (the smiling envelope); You is
 * mailboxes, settings and the account. Kept mail stays in the inbox with its
 * badge — a separate tab for it earned nothing. Tabs switch in place
 * (routerDirection="none"): no push animation, like native tabs. */
export function TabBar({ active }: { active: Tab }) {
  return (
    <>
      <Sidebar />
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
            <span className="tab-bar__inner">
              {tab === 'Mail' ? (
                <span className="tab-bar__logo" aria-hidden="true">
                  {tab === active ? (
                    <img src="/logo.svg" alt="" width="26" height="26" />
                  ) : (
                    <LogoMark />
                  )}
                </span>
              ) : (
                <IonIcon
                  className="tab-bar__icon"
                  icon={glyph(tab, tab === active)}
                  aria-hidden="true"
                />
              )}
              <span className="tab-bar__label">{tab}</span>
            </span>
          </IonRouterLink>
        ))}
      </nav>
    </>
  );
}
