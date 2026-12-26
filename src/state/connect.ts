/** Letting an outside client (an MCP connector such as Claude) act as you:
 * read the request, approve it once, be sent back with the code — or refuse. */
export type ConnectState =
  | { status: 'asking' }
  | { status: 'approving' }
  | { status: 'approved'; redirectTo: string }
  | { status: 'failed'; error: string }
  | { status: 'refused' };

export type ConnectEvent =
  | { type: 'APPROVE' }
  | { type: 'APPROVED'; redirectTo: string }
  | { type: 'FAILED'; error: string }
  | { type: 'REFUSE' }
  | { type: 'RETRY' };

export const initialConnect: ConnectState = { status: 'asking' };

export function connectTransition(state: ConnectState, event: ConnectEvent): ConnectState {
  switch (event.type) {
    case 'APPROVE':
      return state.status === 'asking' ? { status: 'approving' } : state;
    case 'APPROVED':
      return state.status === 'approving'
        ? { status: 'approved', redirectTo: event.redirectTo }
        : state;
    case 'FAILED':
      return state.status === 'approving' ? { status: 'failed', error: event.error } : state;
    case 'REFUSE':
      return state.status === 'asking' || state.status === 'failed' ? { status: 'refused' } : state;
    case 'RETRY':
      return state.status === 'failed' ? { status: 'asking' } : state;
  }
}
