/** A provider's error as a sentence. Gmail answers with a JSON body whose
 * `error.message` (or, from the token endpoint, `error_description`) is the
 * one line worth keeping ("Mail service not enabled", "Token has been expired"). */
export function plainError(message: string): string {
  const json = message.indexOf('{');
  if (json < 0) return message;
  const inner = message.slice(json).match(/"(?:message|error_description)"\s*:\s*"([^"]+)"/);
  return inner ? `${message.slice(0, json).trim()} ${inner[1]}`.trim() : message;
}
