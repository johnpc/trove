import { bareAddress, entriesIn, namesOn } from './addressLine';

/** A To / Cc line as the field shows it. The draft holds the line as ONE
 * string throughout (the quote, Send and the tests all read it that way); the
 * field keeps only what is being typed right now, and every other entry on
 * the line is a chip. */

/** The chips: every entry on the line except the one being typed. */
export function chipsOf(line: string, typing: string): string[] {
  const all = entriesIn(line);
  const t = typing.trim();
  return t && all[all.length - 1] === t ? all.slice(0, -1) : all;
}

/** The line again: the chips, then what is being typed (if anything). */
export const lineOf = (chips: string[], typing: string): string =>
  [...chips, typing.trim()].filter(Boolean).join(', ');

/** Typed text with a comma in it: the part before the comma is a chip now. */
export function splitTyped(text: string): { committed: string | null; typing: string } {
  const at = text.indexOf(',');
  if (at < 0) return { committed: null, typing: text };
  const committed = text.slice(0, at).trim();
  return { committed: committed || null, typing: text.slice(at + 1).trimStart() };
}

/** What a chip says: the person's name, else their address. */
export const chipLabel = (entry: string) => namesOn(entry) || entry;
export const chipTitle = (entry: string) => bareAddress(entry);

/** What a key does on the field: Enter commits an address being typed (the
 * line already holds it, so the field just lets go of it); Backspace on an
 * empty field takes the last chip back as text. Anything else: nothing. */
export function keyAction(key: string, typing: string, chips: string[]): { typing: string } | null {
  if (key === 'Enter' && typing.includes('@')) return { typing: '' };
  if (key === 'Backspace' && typing === '' && chips.length)
    return { typing: chips[chips.length - 1] };
  return null;
}
