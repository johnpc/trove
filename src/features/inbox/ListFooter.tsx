import { IonActionSheet, IonButton, IonFooter, IonIcon, IonToolbar } from '@ionic/react';
import { createOutline, funnel, funnelOutline, searchOutline } from 'ionicons/icons';
import { useState } from 'react';
import { KINDS, type Kind } from './kinds';
import '../mailboxes/mailboxesScreen.css';

interface Props {
  kind: Kind;
  onKind: (kind: Kind) => void;
  onSearch: () => void;
}

/** The phone list's bottom bar, Apple Mail's: filter at the left, compose at
 * the right — and search between them, where the owner's thumb wants it. */
export function ListFooter({ kind, onKind, onSearch }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <IonFooter className="phone-bar">
      <IonToolbar>
        {/* One row, three thumbs' worth of targets: filter, search, compose. */}
        <div className="phone-bar__row">
          <IonButton
            fill="clear"
            onClick={() => setOpen(true)}
            aria-label={kind === 'all' ? 'Filter' : `Filter: ${KINDS[kind]}`}
            aria-pressed={kind !== 'all' ? 'true' : 'false'}
            data-testid="list-filter"
          >
            <IonIcon slot="icon-only" icon={kind === 'all' ? funnelOutline : funnel} />
          </IonButton>
          <IonButton fill="clear" onClick={onSearch} aria-label="Search" data-testid="list-search">
            <IonIcon slot="icon-only" icon={searchOutline} />
          </IonButton>
          <IonButton
            fill="clear"
            routerLink="/compose"
            aria-label="New message"
            data-testid="open-compose"
          >
            <IonIcon slot="icon-only" icon={createOutline} />
          </IonButton>
        </div>
      </IonToolbar>
      <IonActionSheet
        isOpen={open}
        header="Show"
        onDidDismiss={() => setOpen(false)}
        buttons={[
          ...(Object.keys(KINDS) as Kind[]).map((k) => ({
            text: KINDS[k],
            role: k === kind ? 'selected' : undefined,
            handler: () => onKind(k),
            data: { testId: `filter-${k}` },
          })),
          { text: 'Cancel', role: 'cancel' },
        ]}
        data-testid="filter-sheet"
      />
    </IonFooter>
  );
}
