import { IonIcon, IonRouterLink } from '@ionic/react';
import { archiveOutline, chevronForwardOutline } from 'ionicons/icons';

/** The way on when what you are looking for is not in this list: the words
 * found N in the Archive. One line, under the rows, never in their way. */
export function OtherMatches({ count, href }: { count: number; href: string }) {
  if (count === 0) return null;
  return (
    <IonRouterLink className="inbox__elsewhere" routerLink={href} data-testid="other-matches">
      <IonIcon icon={archiveOutline} aria-hidden="true" />
      {count === 1 ? '1 match in the Archive' : `${count} matches in the Archive`}
      <IonIcon icon={chevronForwardOutline} aria-hidden="true" />
    </IonRouterLink>
  );
}
