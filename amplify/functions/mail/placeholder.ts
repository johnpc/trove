/** Is a plain part (or a provider's snippet) really the message, or something a
 * sender left in its place? When it is not, the HTML part has the words. */

/** A plain part that is a template bug, not text. */
const PLACEHOLDER = /^(undefined|null|\[object object\])$/i;
/** "Please enable HTML to view this email": a stub pointing at the HTML part. */
const HTML_STUB = /\b(enable|view|see|supports?|requires?)\b.{0,40}\bhtml\b/i;

/** True when a plain part (or a provider snippet) says nothing about the message. */
export const isPlaceholderText = (text: string): boolean => {
  const t = text.trim();
  return PLACEHOLDER.test(t) || (t.length < 400 && HTML_STUB.test(t)) || onlyLinks(t);
};

/** A plain part that is nothing but a tracking link or a bare URL (DTE, Toast). */
const onlyLinks = (t: string): boolean =>
  /https?:\/\//.test(t) &&
  t.replace(/\S*https?:\/\/\S*/g, '').replace(/[^\p{L}]/gu, '').length < 12;

/** A "plain text" part that is really HTML source (Robinhood's statements). */
export const looksLikeHtml = (text: string): boolean =>
  /^\s*<(?:!doctype\s+html|html[\s>]|head[\s>]|body[\s>])/i.test(text) ||
  // Real tags only: a plain part's links come in angle brackets too (<https://…>).
  (text.match(/<\/?(?:p|div|br|table|tr|td|span|img|font|style|center|a\s)[^>]*>/gi) ?? []).length >
    20;

/** "undefined", "null", "[object Object]": a template bug, never worth showing. */
export const isTemplateBug = (text: string): boolean => PLACEHOLDER.test(text.trim());
