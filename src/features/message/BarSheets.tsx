import { IonActionSheet } from '@ionic/react';
import type { ComponentProps } from 'react';

type Buttons = ComponentProps<typeof IonActionSheet>['buttons'];

/** The message bar's two sheets, Reply and Move, one open at a time. They stay
 * mounted once dismissed (Ionic's controlled sheets do), so tests ask for the
 * one without `.overlay-hidden`. */
export function BarSheets({
  open,
  onClose,
  reply,
  move,
}: {
  open: 'reply' | 'move' | null;
  onClose: () => void;
  reply: Buttons;
  move: Buttons;
}) {
  return (
    <>
      <IonActionSheet
        isOpen={open === 'reply'}
        onDidDismiss={onClose}
        buttons={reply}
        data-testid="reply-sheet"
      />
      <IonActionSheet
        isOpen={open === 'move'}
        header="Move to"
        onDidDismiss={onClose}
        buttons={move}
        data-testid="move-sheet"
      />
    </>
  );
}
