/** The words a search is made of, and how each provider is asked for them. */

/** At most this many words go to the provider; the rest would only narrow what
 * the first six already found, and every term costs the server a pass. */
const MAX_WORDS = 6;

/** Lower-cased words, blanks dropped, duplicates folded, in the order typed. */
export function searchWords(query: string): string[] {
  const seen = new Set<string>();
  for (const w of query.toLowerCase().split(/\s+/)) if (w) seen.add(w);
  return [...seen].slice(0, MAX_WORDS);
}

/** Gmail's own query language: the words (Gmail ANDs them and searches bodies),
 * less what no one is looking for when they search their mail. */
export const gmailQuery = (words: string[]): string =>
  `${words.join(' ')} -in:spam -in:trash -in:drafts`;

/** An IMAP search that ANDs a TEXT term per word. imapflow takes one `text`
 * per object and ANDs an object's keys; a single-item `or` compiles to the
 * bare term, so nesting one gives `TEXT a TEXT b …` — a plain conjunction.
 * (A quoted phrase would match the phrase only; Gmail matches words.) */
export interface ImapTextQuery {
  text: string;
  or?: ImapTextQuery[];
}
export function imapTextQuery(words: string[]): ImapTextQuery {
  const [first, ...rest] = words;
  const q: ImapTextQuery = { text: first };
  if (rest.length) q.or = [imapTextQuery(rest)];
  return q;
}

/** Whether every word appears in the text (how the fake and the client match). */
export const mentionsAll = (hay: string, words: string[]): boolean => {
  const h = hay.toLowerCase();
  return words.every((w) => h.includes(w));
};
