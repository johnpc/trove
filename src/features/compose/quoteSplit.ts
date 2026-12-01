/** A reply's body, told apart: what the writer typed, and the quoted message
 * under it. The draft still stores ONE body — the typed part followed by the
 * quote, byte for byte — so sending, saving and every provider see exactly what
 * they always did; only the screen shows the two differently. */
export interface SplitBody {
  typed: string;
  /** The quote with its leading blank lines and header, exactly as stored. */
  quote: string;
}

const HEADER = /^On .+ wrote:$/;
const QUOTED = /^>/;

/** The index of the line above the trailing run of quoted lines (-1 if the
 * whole body is quoted). */
function aboveQuotedRun(lines: string[]): number {
  let i = lines.length - 1;
  while (i >= 0 && QUOTED.test(lines[i])) i--;
  return i;
}

/** Where the quote starts, or -1: a header line ("On …, X wrote:") whose every
 * following line is quoted, plus the blank lines just above it. */
function quoteStart(lines: string[]): number {
  let i = aboveQuotedRun(lines);
  const nothingQuoted = i === lines.length - 1;
  if (i < 0 || nothingQuoted || !HEADER.test(lines[i])) return -1;
  while (i > 0 && lines[i - 1] === '') i--;
  return i;
}

export function splitQuote(body: string): SplitBody {
  const lines = body.split('\n');
  const at = quoteStart(lines);
  if (at < 0) return { typed: body, quote: '' };
  const typed = lines.slice(0, at).join('\n');
  // The newline between the typed part and the quote belongs to the quote,
  // so `typed + quote` is the body again.
  return { typed, quote: (at > 0 ? '\n' : '') + lines.slice(at).join('\n') };
}

export const joinQuote = (typed: string, quote: string): string => typed + quote;

/** The typed part of `body` under a quote fixed when the draft opened. Not a
 * fresh split: blank lines the writer types at the end would be read as the
 * quote's own and vanish from the field mid-typing. */
export const typedPart = (body: string, quote: string): string =>
  quote && body.endsWith(quote) ? body.slice(0, body.length - quote.length) : body;

/** The quote as a reader sees it: its header, then its lines one level down. */
export function quoteView(quote: string): { header: string; lines: string[] } {
  const lines = quote
    .split('\n')
    .filter((l, i, all) => l !== '' || i > all.findIndex((x) => HEADER.test(x)));
  const h = lines.findIndex((l) => HEADER.test(l));
  return {
    header: h >= 0 ? lines[h] : '',
    lines: lines.slice(h + 1).map((l) => l.replace(/^> ?/, '')),
  };
}
