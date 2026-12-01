import { initialUndo, undoTransition, type UndoEvent, type UndoState } from '../../state/undo';
import type { InboxMessage } from './triage';

/** The one Undo batch for the app process: the list, the reading pane and the
 * message page all archive into it, and the toast's Undo reads it at the
 * moment it is pressed — not a copy taken when the toast was shown. */
let state: UndoState<InboxMessage> = initialUndo;

export function dispatchUndo(event: UndoEvent<InboxMessage>): UndoState<InboxMessage> {
  state = undoTransition(state, event);
  return state;
}

export const getUndo = (): UndoState<InboxMessage> => state;
