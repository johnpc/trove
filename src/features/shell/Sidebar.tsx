import { IonButton, IonIcon } from '@ionic/react';
import { createOutline } from 'ionicons/icons';
import { useLocation } from 'react-router-dom';
import { useFolders } from '../inbox/folderApi';
import { useInboxMessages } from '../inbox/inboxApi';
import { useSavedDrafts } from '../compose/useSavedDrafts';
import { useMailboxes } from '../settings/mailboxApi';
import { link } from './SidebarLink';
import { sidebarItems } from './sidebarItems';
import { skipToContent } from './skipToContent';
import { unreadCounts } from './unreadCounts';
import { useRailLayout } from './useWideLayout';
import './tabBar.css';

/** Wide-screen navigation: the mail client's left column. Inbox, Archive, each
 * mailbox (the same filter the chips offer on phones), and You at the bottom.
 * Mounted only when wide, so phones never pay for its mailbox query. */
export function Sidebar() {
  return useRailLayout() ? <SidebarBody /> : null;
}

function SidebarBody() {
  const { pathname, search } = useLocation();
  const mailboxes = useMailboxes();
  const inbox = useInboxMessages();
  const folders = useFolders();
  const groups = sidebarItems(
    mailboxes.data ?? [],
    pathname,
    search,
    unreadCounts(inbox.data ?? []),
    folders.data ?? [],
    useSavedDrafts().length,
  );
  return (
    <aside className="sidebar" aria-label="Primary" data-testid="sidebar">
      {/* First stop of every page: a way past the column. Invisible until focused. */}
      <button
        type="button"
        className="sidebar__skip"
        onClick={skipToContent}
        data-testid="skip-to-content"
      >
        Skip to content
      </button>
      <div className="sidebar__brand">
        <img src="/logo.svg" alt="" width="28" height="28" />
        <span className="sidebar__name">Trove</span>
      </div>
      <IonButton
        className="sidebar__compose"
        routerLink="/compose"
        expand="block"
        aria-label="New message"
        data-testid="side-compose"
      >
        <IonIcon slot="start" icon={createOutline} aria-hidden="true" />
        <span className="sidebar__label">New message</span>
      </IonButton>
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
