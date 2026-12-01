import type { FolderRecord } from '../../lib/dataClient';
import type { InboxMessage } from '../inbox/triage';

/** The "Move to" sheet's buttons: the Inbox when the message is filed, then
 * every other folder of its mailbox, then Cancel. Shared by the pane's Move
 * menu and the phone's bar. */
export function moveButtons(
  m: InboxMessage,
  folders: FolderRecord[],
  onMove: (to: FolderRecord | null) => void,
) {
  const targets = folders.filter((f) => f.externalId !== m.folder);
  return [
    ...(m.folder
      ? [{ text: 'Inbox', handler: () => onMove(null), data: { testId: 'move-to-inbox' } }]
      : []),
    ...targets.map((f) => ({
      text: f.name,
      handler: () => onMove(f),
      data: { testId: `move-to-${f.externalId}` },
    })),
    { text: 'Cancel', role: 'cancel' },
  ];
}
