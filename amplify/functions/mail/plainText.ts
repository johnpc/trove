/** Text from mail as people read it: HTML entities decoded, invisible preheader
 * padding dropped, and a sender's placeholder plain part ("undefined", "please
 * enable HTML") never standing in for the message its HTML part carries. */

/** Named entities mail actually uses; numeric ones decode by code point. */
const NAMED: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  bull: '•',
  middot: '·',
  copy: '©',
  reg: '®',
  trade: '™',
  zwnj: '',
  zwj: '',
  shy: '',
};

const codePoint = (n: number): string =>
  Number.isInteger(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';

function decodeOne(whole: string, name: string): string {
  if (name[0] !== '#') return NAMED[name.toLowerCase()] ?? whole;
  const hex = name[1] === 'x' || name[1] === 'X';
  return codePoint(parseInt(name.slice(hex ? 2 : 1), hex ? 16 : 10)) || whole;
}

/** Zero-width and combining fillers senders pad preheaders with. */
const INVISIBLE = /[\u200b-\u200d\u2060\ufeff\u00ad]|\u034f/g;

/** `I&#39;m` → `I'm`, `&rsquo;` → `’`, `&#x2014;` → `—`; unknown entities stay. */
export const decodeEntities = (s: string): string =>
  s.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, decodeOne).replace(INVISIBLE, '');

/** Plain text from an HTML body: tags out, entities decoded, whitespace folded. */
export function htmlToText(html: string): string {
  const bare = html
    .replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>|<\/p>|<\/div>|<\/tr>|<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  return decodeEntities(bare)
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
}

/** A plain part that is a template bug, not text. */
const PLACEHOLDER = /^(undefined|null|\[object object\])$/i;
/** "Please enable HTML to view this email": a stub pointing at the HTML part. */
const HTML_STUB = /\b(enable|view|see|supports?|requires?)\b.{0,40}\bhtml\b/i;

/** True when a plain part (or a provider snippet) says nothing about the message. */
export const isPlaceholderText = (text: string): boolean => {
  const t = text.trim();
  return PLACEHOLDER.test(t) || (t.length < 400 && HTML_STUB.test(t));
};

/** The message's readable text: its plain part, unless that is a placeholder
 * and the HTML part has the words. */
export function plainBody(text: string | null | undefined, html: string | null | undefined) {
  // Some senders write their preheader filler into the plain part as escaped
  // entities (`&zwnj; &#847;` x 500); decode it like the HTML.
  const raw = decodeEntities(text ?? '').trim();
  const plain = PLACEHOLDER.test(raw) ? '' : raw;
  if (plain && !(html && isPlaceholderText(plain))) return plain;
  return (html ? htmlToText(html) : '') || plain;
}

/** A stored preview as the row shows it: rows synced before the decode fix
 * still hold `&#39;` and a literal "undefined". */
export function shownSnippet(snippet: string): string {
  const s = decodeEntities(snippet).trim();
  return PLACEHOLDER.test(s) ? '' : s;
}
