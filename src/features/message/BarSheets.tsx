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
  subject,
}: {
  open: 'reply' | 'move' | null;
  onClose: () => void;
  reply: Buttons;
  move: Buttons;
  /** What the sheet's actions will act on; a sheet with no title is a list of
   * verbs with no object. */
  subject?: string;
}) {
  return (
    <>
      <IonActionSheet
        isOpen={open === 'reply'}
        header={subject}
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
