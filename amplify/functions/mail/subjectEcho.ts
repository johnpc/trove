/** Previews that only say the subject again. A row already shows the subject
 * one line up, so a preview opening with it (or a near-copy: CSLC's "Loyalty
 * Day at CSLC is this Wednesday!" under "…is this Wed., Dec. 9th!") wastes the
 * line; a preview that is nothing but the subject is better blank. */

const words = (s: string): Set<string> =>
  new Set(
    s
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 1),
  );

/** How much of the smaller word set the other covers, 0..1. */
function overlap(a: Set<string>, b: Set<string>): number {
  let shared = 0;
  for (const w of a) if (b.has(w)) shared++;
  return shared / Math.max(1, Math.min(a.size, b.size));
}

/** Words the text has that the subject does not: what it adds. "FAFSA PIN
 * NUMBER : 2191" under "FAFSA PIN" adds the PIN, so it is no echo. */
const added = (text: Set<string>, subject: Set<string>) =>
  [...text].filter((w) => !subject.has(w)).length;

const ECHO = 0.75;

/** The whole text is the subject again (or as near as makes no difference). */
export function isEcho(text: string, subject: string | undefined): boolean {
  if (!subject) return false;
  const t = words(text);
  const s = words(subject);
  return t.size > 0 && added(t, s) <= 1 && overlap(t, s) >= ECHO;
}

/** The preview with an opening sentence that echoes the subject taken off,
 * when something follows it. */
export function dropEchoedSubject(text: string, subject: string | undefined): string {
  const m = text.match(/^(.{6,160}?[.!?])\s+(\S[\s\S]*)$/);
  if (!m || !subject) return text;
  const first = words(m[1]);
  const subj = words(subject);
  return first.size >= 3 && added(first, subj) <= 2 && overlap(first, subj) >= ECHO ? m[2] : text;
}
