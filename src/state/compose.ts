/** The life of one draft. The draft's TEXT is derived (the seed its URL implies
 * plus what the writer typed); this is the part with a lifecycle: waiting for
 * the message it quotes, writing (clean or dirty), sending, sent, or unable to
 * open at all. Keeping it here means no component has to guess from a handful
 * of booleans whether Send may fire or a discard needs confirming. */

export type ComposeState =
  | { status: 'loading' }
  /** The quoted message could not be read: a reply with nothing to reply to. */
  | { status: 'unavailable' }
  | { status: 'writing'; error: string | null }
  | { status: 'sending' }
  | { status: 'sent' };

export type ComposeEvent =
  /** The seed is known (quote resolved, identities loaded). */
  | { type: 'READY' }
  | { type: 'QUOTE_FAILED' }
  | { type: 'EDIT' }
  | { type: 'SEND' }
  | { type: 'SENT' }
  | { type: 'FAILED'; error: string };

export const initialCompose: ComposeState = { status: 'loading' };

/** True while the draft is on screen and can be typed into. */
export const isWritable = (s: ComposeState) => s.status === 'writing';
/** True while the draft is on screen at all: writing, mid-send, or just sent. */
export const isOnScreen = (s: ComposeState) =>
  s.status === 'writing' || s.status === 'sending' || s.status === 'sent';
/** True while a send is in flight: Send and Cancel both wait for it. */
export const isSending = (s: ComposeState) => s.status === 'sending';
/** What the last send failed with, if it did. */
export const sendError = (s: ComposeState) => (s.status === 'writing' ? s.error : null);
export function composeTransition(state: ComposeState, event: ComposeEvent): ComposeState {
  switch (event.type) {
    case 'READY':
      // A late seed (the mailbox list arriving) must not undo what was typed.
      return state.status === 'loading' || state.status === 'unavailable'
        ? { status: 'writing', error: null }
        : state;
    case 'QUOTE_FAILED':
      return state.status === 'loading' ? { status: 'unavailable' } : state;
    case 'EDIT':
      // Typing clears the last send's complaint; what is "typed" itself is the
      // draft's business (the seed its URL implies versus what it holds now).
      return state.status === 'writing' ? { status: 'writing', error: null } : state;
    case 'SEND':
      return state.status === 'writing' ? { status: 'sending' } : state;
    case 'SENT':
      return state.status === 'sending' ? { status: 'sent' } : state;
    case 'FAILED':
      return state.status === 'sending' ? { status: 'writing', error: event.error } : state;
  }
}
