/** A provider's error as a sentence. Gmail answers with a JSON body whose
 * `error.message` (or, from the token endpoint, `error_description`) is the
 * one line worth keeping ("Mail service not enabled", "Token has been expired"). */
export function plainError(message: string): string {
  const json = message.indexOf('{');
  if (json < 0) return message;
  const inner = message.slice(json).match(/"(?:message|error_description)"\s*:\s*"([^"]+)"/);
  return inner ? `${message.slice(0, json).trim()} ${inner[1]}`.trim() : message;
}

/** What imapflow hangs on a failed command: the server's own words
 * (`responseText`, e.g. "[AUTHENTICATIONFAILED] Invalid credentials") and the
 * command it refused. Its `message` alone is "Command failed", which told us
 * nothing about a mailbox that broke after a week of syncing. */
export interface ImapFailure extends Error {
  responseText?: string;
  serverResponseCode?: string;
  executedCommand?: string;
  command?: string;
}

/** The sentence recorded on a mailbox for any provider's error: Gmail's JSON
 * reduced to its message, an IMAP refusal with the server's reason and the
 * command (the tag and arguments dropped — a FETCH's UID list says nothing). */
export function describeError(e: ImapFailure | string): string {
  if (typeof e === 'string') return plainError(e);
  const reason = e.responseText?.trim();
  // "A9 UID FETCH 1:* (…)" → "UID FETCH": the verb, with its UID prefix when it has one.
  const words = (e.executedCommand ?? e.command ?? '').replace(/^\S+\s+(?=[A-Z])/, '').split(/\s+/);
  const command = (words[0]?.toUpperCase() === 'UID' ? words.slice(0, 2) : words.slice(0, 1))
    .join(' ')
    .toUpperCase();
  if (!reason && !command) return plainError(e.message);
  const why = reason ? `: ${reason}` : '';
  const what = command ? ` (${command})` : '';
  return `${plainError(e.message)}${why}${what}`;
}
