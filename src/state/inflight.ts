/** Which of several keyed actions are in flight right now (files opening,
 * one per tap). A mutation's own `isPending` + `variables` only ever names the
 * LAST call, so tapping two files in a row showed only the second as
 * "Opening…" and let the first be tapped again mid-flight. */
export type InFlight = ReadonlySet<string>;

export const noneInFlight: InFlight = new Set();

/** Start `key`; the same set when it is already running (a second tap is ignored). */
export function started(s: InFlight, key: string): InFlight {
  if (s.has(key)) return s;
  return new Set(s).add(key);
}

/** `key` settled, either way; the same set when it was not running. */
export function settled(s: InFlight, key: string): InFlight {
  if (!s.has(key)) return s;
  const next = new Set(s);
  next.delete(key);
  return next;
}
