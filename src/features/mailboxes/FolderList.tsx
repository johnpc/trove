import { IonIcon, IonItem, IonLabel, IonList, IonListHeader } from '@ionic/react';
import { folderOutline } from 'ionicons/icons';
import { foldersOf, useFolders } from '../inbox/folderApi';
import './mailboxesScreen.css';

/** The mailbox's folders, each a way into what is filed there. On phones and
 * the compact rail this is how folders are reached; the full sidebar lists
 * them too. Hidden when the mailbox has none. */
export function FolderList({ mailboxId }: { mailboxId: string }) {
  const folders = foldersOf(useFolders().data, mailboxId);
  if (folders.length === 0) return null;
  return (
    <>
      <IonListHeader>Folders</IonListHeader>
      <IonList inset data-testid="folder-list">
        {folders.map((f) => (
          <IonItem
            key={f.id}
            button
            detail
            routerLink={`/folder/${mailboxId}/${encodeURIComponent(f.externalId)}`}
            data-testid="folder-row"
          >
            <span className="mbx__slot" slot="start" aria-hidden="true">
              <IonIcon icon={folderOutline} />
            </span>
            <IonLabel>{f.name}</IonLabel>
          </IonItem>
        ))}
      </IonList>
    </>
  );
}
