import { IonIcon, IonItem, IonLabel, IonList } from '@ionic/react';
import { chevronDownOutline, chevronForwardOutline, folderOutline } from 'ionicons/icons';
import type { SidebarItem } from '../shell/sidebarItems';

/** A mailbox's folders as one inset card under the mailbox's name. The section
 * header is the way to fold them away — a mailbox with ten folders should not
 * cost ten rows of this screen — and the arrangement is remembered per device. */
export function FolderCards({
  box,
  folders,
  collapsed,
  onToggle,
}: {
  box: SidebarItem;
  folders: SidebarItem[];
  collapsed: boolean;
  onToggle: () => void;
}) {
  if (!folders.length) return null;
  const id = box.testId.replace('side-mailbox-', '');
  return (
    <section aria-label={`${box.label} folders`}>
      <h2 className="mbx__section">
        <button
          type="button"
          className="mbx__fold"
          onClick={onToggle}
          aria-expanded={collapsed ? 'false' : 'true'}
          data-testid={`mailboxes-fold-${id}`}
        >
          <IonIcon
            className="mbx__fold-chevron"
            icon={collapsed ? chevronForwardOutline : chevronDownOutline}
            aria-hidden="true"
          />
          {box.label}
          {collapsed && (
            <span className="mbx__fold-count tv-muted">
              {folders.length === 1 ? '1 folder' : `${folders.length} folders`}
            </span>
          )}
        </button>
      </h2>
      {!collapsed && (
        <IonList inset data-testid={`mailboxes-folders-${id}`}>
          {folders.map((f) => (
            <IonItem
              key={f.testId}
              routerLink={f.to}
              detail
              data-testid={f.testId.replace('side-', 'mailboxes-')}
            >
              <span className="mbx__slot" slot="start" aria-hidden="true">
                <IonIcon icon={folderOutline} />
              </span>
              <IonLabel>{f.label}</IonLabel>
            </IonItem>
          ))}
        </IonList>
      )}
    </section>
  );
}
