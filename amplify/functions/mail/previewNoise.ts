/** What a preview line never needs, wherever it is cleaned: when a preview is
 * made from a body, and again when a row shows a preview stored before a rule
 * here existed. */

/** Links and unfilled template tokens a plain part carries inline
 * ("[https://c5.patreon.com/…]", "%opentrack%", "##varLangText1##"). */
const LINK_NOISE =
  /\[https?:\/\/[^\]]*\]|<https?:\/\/[^>]*>|\(https?:\/\/[^)]*\)|https?:\/\/\S+|%[a-z_]+%|##\w+##/gi;
/** An image's label read out as text: "USPS Logo", "World of Hyatt Logo",
 * "AWS logo", "Suitcase Icon". */
const BRAND_LOGO =
  /\b(?:[A-Z][\w&.'’-]*\s+(?:(?:of|the|and|&)\s+)?){1,3}(?:[Ll]ogo|[Ii]con)\b[\s:.,-]*/g;
/** A MIME header block a sender pasted into the body, as one folded line
 * ("Content-Type: text/plain; charset=UTF-8 Content-Transfer-Encoding: 7bit"). */
const FLAT_HEADERS =
  /^\s*(?:(?:content-[\w-]+|mime-version):\s*[\w/.+-]+(?:;\s*[\w-]+="?[\w.+-]+"?)*\s*)+/i;

/** A newsletter's plain-text markup (beehiiv, Substack): "View image:",
 * "Follow image link:", "Caption:", markdown's **bold**, and divider rules
 * ("----------", "*****"). */
const NEWSLETTER_MARKUP = /\b(?:view image|follow image link|caption)\s*:\s*|\*\*|[-=_*~•]{4,}/gi;

/** Text with links, tokens, image labels and a leading header block taken out,
 * and the empty brackets a removed link leaves behind. */
export const stripNoise = (text: string): string =>
  text
    .replace(FLAT_HEADERS, ' ')
    .replace(LINK_NOISE, ' ')
    .replace(BRAND_LOGO, ' ')
    .replace(NEWSLETTER_MARKUP, ' ')
    .replace(/\(\s*\)|\[\s*\]/g, ' ');
