/** Session state: resolving → signed in (with the email) or signed out. */
export type AuthState =
  | { status: 'loading'; email: null }
  | { status: 'authenticated'; email: string }
  | { status: 'unauthenticated'; email: null };

export type AuthEvent =
  | { type: 'RESOLVED'; email: string | null } // session check or sign-in finished
  | { type: 'SIGNED_OUT' };

export const initialAuth: AuthState = { status: 'loading', email: null };

export function authTransition(_state: AuthState, event: AuthEvent): AuthState {
  switch (event.type) {
    case 'RESOLVED':
      return event.email
        ? { status: 'authenticated', email: event.email }
        : { status: 'unauthenticated', email: null };
    case 'SIGNED_OUT':
      return { status: 'unauthenticated', email: null };
  }
}
