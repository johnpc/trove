/** Parses an RFC 5322 mailbox like `"Priya N" <priya@acme.com>` into its parts. */
export function parseAddress(raw: string | null | undefined): { name: string; address: string } {
  const s = (raw ?? '').trim();
  const m = s.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  if (m) {
    const address = m[2].trim().toLowerCase();
    const name = m[1].trim() || address.split('@')[0];
    return { name, address };
  }
  const address = s.replace(/^<|>$/g, '').toLowerCase();
  return { name: address.split('@')[0] || address, address };
}

/** Every address in a To/Cc header list. */
export function parseAddressList(
  raw: string | null | undefined,
): { name: string; address: string }[] {
  return (raw ?? '')
    .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map(parseAddress)
    .filter((a) => a.address.includes('@'));
}

/** Plain text from an HTML body: tags out, entities decoded, whitespace folded. */
export function htmlToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>|<\/p>|<\/div>|<\/tr>|<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
}

/** The first line or so of a body, for the list row. */
export function snippetOf(text: string, max = 160): string {
  const one = text.replace(/\s+/g, ' ').trim();
  return one.length > max ? `${one.slice(0, max - 1)}…` : one;
}

/** Boilerplate a text body tends to open with, none of it the message. */
const LEAD_NOISE = [
  /^view (this (email|message) )?(in|on) (your |a )?(web )?browser[.:]?\s*/i,
  /^\(?https?:\/\/\S+\)?\s*/i,
];
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SEP = /^[\s.:,\-\u2013\u2014|]+/;

/** Peel the sender's name, the subject and link boilerplate off the front, as
 * many times as they keep appearing (a header can repeat them). */
function peelLeads(one: string, about: { subject?: string; fromName?: string }): string {
  const leads = [about.fromName, about.subject]
    .filter((s): s is string => !!s && s.trim().length > 1)
    .map((s) => new RegExp(`^${escapeRe(s.trim())}[\\s.:,\\-\u2013\u2014|]*`, 'i'));
  for (let pass = 0; pass < 4; pass++) {
    const before = one;
    for (const re of [...leads, ...LEAD_NOISE]) one = one.replace(re, '');
    if (one === before) break;
  }
  return one;
}

/** "iTunes Connect <subject> …": a header line the sender put BEFORE the subject
 * shields it from the anchored peel; when the subject sits within the first
 * words, everything through it is header, not message. */
function cutThroughSubject(one: string, subject: string | undefined): string {
  const needle = subject?.trim();
  if (!needle || needle.length <= 3) return one;
  const at = one.toLowerCase().indexOf(needle.toLowerCase());
  if (at < 0 || at >= 80) return one;
  return one.slice(at + needle.length).replace(SEP, '');
}

/** The row's preview: the body's first words with the sender's name, the
 * subject and link boilerplate peeled off the front — "Tailscale Inc.
 * (https://tailscale.com) Tailscale Inc. Receipt from…" said nothing a reader
 * did not already have in the row. */
export function previewOf(text: string, about: { subject?: string; fromName?: string }): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  const cut = cutThroughSubject(peelLeads(flat, about), about.subject);
  const one = cut.replace(/^view this post on the web at \S+\s*/i, '');
  return snippetOf(one || text);
}

/** DynamoDB holds 400 KB per item; a signature of inlined logos can pass that
 * on its own. Above this, the reader gets the text body only. */
const HTML_LIMIT = 150_000;
export const keepHtml = (html: string | null | undefined): string | null =>
  typeof html === 'string' && html.length > 0 && html.length <= HTML_LIMIT ? html : null;
