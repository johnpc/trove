/** Text from mail as people read it: HTML entities decoded, invisible preheader
 * padding dropped, and a sender's placeholder plain part ("undefined", "please
 * enable HTML") never standing in for the message its HTML part carries. */

import { isPlaceholderText, isTemplateBug, looksLikeHtml } from './placeholder';
import { stripNoise } from './previewNoise';
import { isEcho } from './subjectEcho';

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
    // Comments hold template leftovers (`##varLangText1##`) and Outlook-only blocks.
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>|<\/p>|<\/div>|<\/tr>|<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  return decodeEntities(bare)
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
}

/** MIME headers a sender pasted into the body itself (USPS Informed Delivery's
 * plain part opens with its own `Content-Type:` and `Content-Transfer-Encoding:`). */
const LEAKED_HEADERS = /^\s*(?:(?:content-[\w-]+|mime-version):[^\n]*\n)+/i;

/** The message's readable text: its plain part, unless that is a placeholder
 * and the HTML part has the words. */
export function plainBody(text: string | null | undefined, html: string | null | undefined) {
  // A "plain" part that is HTML source reads as HTML: the HTML part's words, or its own.
  if (looksLikeHtml(text ?? '')) return htmlToText(html || (text ?? ''));
  // Some senders write their preheader filler into the plain part as escaped
  // entities (`&zwnj; &#847;` x 500); decode it like the HTML.
  const raw = decodeEntities(text ?? '')
    .replace(LEAKED_HEADERS, '')
    .trim();
  const plain = isTemplateBug(raw) ? '' : raw;
  if (plain && !(html && isPlaceholderText(plain))) return plain;
  return (html ? htmlToText(html) : '') || plain;
}

/** A stored preview as the row shows it: rows synced before the decode fix
 * still hold `&#39;` and a literal "undefined". */
export function shownSnippet(snippet: string, subject?: string): string {
  if (looksLikeHtml(snippet)) return '';
  const s = stripNoise(decodeEntities(snippet)).replace(/\s+/g, ' ').trim();
  if (isTemplateBug(s) || isEcho(s, subject)) return '';
  return s.replace(/^[\s|.:,\-\u2013\u2014]+/, '');
}
