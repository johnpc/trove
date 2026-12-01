import { IonIcon, IonItem, IonLabel, IonList } from '@ionic/react';
import { folderOutline } from 'ionicons/icons';
import type { SidebarItem } from '../shell/sidebarItems';

/** A mailbox's folders as one inset card under the mailbox's name — a small
 * grey section header above the card, as iOS grouped lists do. Nothing when
 * the mailbox has no folders. */
export function FolderCards({ box, folders }: { box: SidebarItem; folders: SidebarItem[] }) {
  if (!folders.length) return null;
  return (
    <section aria-label={`${box.label} folders`}>
      <h2 className="mbx__section">{box.label}</h2>
      <IonList inset>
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
    </section>
  );
}
