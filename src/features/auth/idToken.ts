/** Reads the email claim out of a provider identity token (JWT) without
 * verifying it — verification is the backend's job; the client only needs the
 * email to know which Cognito account to open. */
export function emailFromIdToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const json = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
    const payload = JSON.parse(json) as { email?: string };
    return typeof payload.email === 'string' ? payload.email.toLowerCase() : null;
  } catch {
    return null;
  }
}
