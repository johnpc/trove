import { IonIcon, IonRouterLink } from '@ionic/react';
import { archiveOutline, personOutline } from 'ionicons/icons';
import { useLocation } from 'react-router-dom';
import { useMailboxes } from '../settings/mailboxApi';
import { LogoMark } from './LogoMark';
import { sidebarItems, type SidebarItem } from './sidebarItems';
import { useWideLayout } from './useWideLayout';

/** Wide-screen navigation: the mail client's left column. Inbox, Archive, each
 * mailbox (the same filter the chips offer on phones), and You at the bottom.
 * Mounted only when wide, so phones never pay for its mailbox query. */
export function Sidebar() {
  return useWideLayout() ? <SidebarBody /> : null;
}

function SidebarBody() {
  const { pathname, search } = useLocation();
  const mailboxes = useMailboxes();
  const groups = sidebarItems(mailboxes.data ?? [], pathname, search);
  return (
    <aside className="sidebar" aria-label="Primary" data-testid="sidebar">
      <div className="sidebar__brand">
        <img src="/logo.svg" alt="" width="28" height="28" />
        <span className="sidebar__name">Trove</span>
      </div>
      <nav className="sidebar__group">{groups.main.map(link)}</nav>
      {groups.mailboxes.length > 0 && (
        <nav className="sidebar__group" aria-label="Mailboxes">
          <h2 className="sidebar__heading">Mailboxes</h2>
          {groups.mailboxes.map(link)}
        </nav>
      )}
      <nav className="sidebar__group sidebar__group--end">{groups.end.map(link)}</nav>
    </aside>
  );
}

const ICONS = { inbox: null, archive: archiveOutline, mailbox: null, you: personOutline } as const;

function link(item: SidebarItem) {
  return (
    <IonRouterLink
      key={item.testId}
      routerLink={item.to}
      routerDirection="none"
      className={item.active ? 'sidebar__item sidebar__item--active' : 'sidebar__item'}
      aria-current={item.active ? 'page' : undefined}
      aria-label={item.label} /* the compact rail hides the text */
      data-testid={item.testId}
    >
      {/* ion-router-link slots children into an inline anchor: the row layout
          needs a wrapper we own, like the tab bar's. */}
      <span className="sidebar__inner">
        {item.kind === 'inbox' && <LogoMark size={20} />}
        {item.kind === 'mailbox' && (
          <span className="sidebar__dot" style={{ background: item.color }} aria-hidden="true" />
        )}
        {ICONS[item.kind] && <IonIcon icon={ICONS[item.kind] ?? undefined} aria-hidden="true" />}
        <span className="sidebar__label">{item.label}</span>
      </span>
    </IonRouterLink>
  );
}
