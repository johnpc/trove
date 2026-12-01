import { IonIcon, IonRouterLink } from '@ionic/react';
import type { CSSProperties } from 'react';
import { archiveOutline, documentTextOutline, folderOutline, personOutline } from 'ionicons/icons';
import { LogoMark } from './LogoMark';
import type { SidebarItem } from './sidebarItems';

const ICONS = {
  inbox: null,
  archive: archiveOutline,
  drafts: documentTextOutline,
  mailbox: null,
  folder: folderOutline,
  you: personOutline,
} as const;

const classFor = (item: SidebarItem) =>
  [
    'sidebar__item',
    item.kind === 'folder' && 'sidebar__item--folder',
    item.active && 'sidebar__item--active',
    item.within && 'sidebar__item--within',
  ]
    .filter(Boolean)
    .join(' ');

export function link(item: SidebarItem) {
  return (
    <IonRouterLink
      key={item.testId}
      routerLink={item.to}
      routerDirection="none"
      className={classFor(item)}
      aria-current={item.active ? 'page' : undefined}
      title={item.label}
      data-testid={item.testId}
    >
      {/* ion-router-link slots children into an inline anchor: the row layout
          needs a wrapper we own, like the tab bar's. */}
      <span className="sidebar__inner">
        {item.kind === 'inbox' && <LogoMark size={20} />}
        {item.kind === 'mailbox' && (
          <span
            className="sidebar__dot"
            /* The colour is data, free-form; the stylesheet mixes it toward
               the theme's text so a navy mailbox is still a mark in dark mode. */
            style={{ '--tv-mailbox': item.color } as CSSProperties}
            aria-hidden="true"
          >
            {item.label.charAt(0).toUpperCase()}
          </span>
        )}
        {ICONS[item.kind] && <IonIcon icon={ICONS[item.kind] ?? undefined} aria-hidden="true" />}
        <span className="sidebar__label">{item.label}</span>
        {!!item.count && (
          <span className="sidebar__count" aria-label={`${item.count} unread`}>
            {item.count}
          </span>
        )}
      </span>
    </IonRouterLink>
  );
}
