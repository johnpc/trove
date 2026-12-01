import DOMPurify from 'dompurify';
import { cleanStyle } from './mailCss';

export { cleanStyle } from './mailCss';

/** Tags a mail body never needs and that could run code, restyle the app, or
 * phone home. Everything structural (tables, lists, images, links) stays. */
const FORBID_TAGS = [
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'form',
  'input',
  'button',
  'link',
  'meta',
  'base',
  'svg',
  // Media fetch remote URLs the moment they render; mail does not need them.
  'video',
  'audio',
  'source',
  'track',
  'picture',
];
/** Attributes that fetch (`srcset`, `background`), that reach the app's
 * chrome (`target`, `tabindex`, `role`). Inline `style` and the presentational
 * colour attributes STAY — every receipt and newsletter is a table laid out by
 * them, and without them the layout collapsed into a tall column of gaps with
 * the hidden preheader showing. `style` is filtered declaration by declaration
 * (below); the mail renders on its own light paper, so a sender's colours
 * always meet the background they were written for. */
const FORBID_ATTR = ['srcset', 'background', 'target', 'tabindex', 'role'];

const WEB_LINK = /^(https?:|mailto:)/i;
let hooked = false;
/** Only real web links survive, and each opens in a new tab that cannot reach
 * back (`noopener`). Relative or fragment hrefs mean nothing outside the
 * sender's site, so they become plain text. */
function hookLinks() {
  if (hooked) return;
  hooked = true;
  DOMPurify.addHook('uponSanitizeAttribute', (_node, data) => {
    if (data.attrName !== 'style') return;
    data.attrValue = cleanStyle(data.attrValue);
    if (!data.attrValue) data.keepAttr = false;
  });
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.nodeName !== 'A') return;
    if (!WEB_LINK.test(node.getAttribute('href') ?? '')) return node.removeAttribute('href');
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener noreferrer');
  });
}

/** Inline data is the only image that loads without telling anyone. */
const isInline = (src: string | null) => /^data:image\//i.test(src ?? '');
/** A `cid:` reference points at an attachment this view never has. */
const isUnresolvable = (src: string | null) => /^cid:/i.test(src ?? '');

/** A held image becomes a labelled chip (an <img> without src paints a broken
 * glyph). */
function holdImage(img: HTMLImageElement) {
  const chip = img.ownerDocument.createElement('span');
  chip.className = 'mail__held';
  chip.setAttribute('role', 'img');
  const alt = img.getAttribute('alt')?.trim() || 'Image';
  chip.setAttribute('aria-label', `${alt} (hidden)`);
  chip.textContent = alt;
  img.replaceWith(chip);
}

/** The sender's HTML, safe to render: scripts and styling stripped, links
 * neutered, and remote images held back (they report read receipts) until the
 * reader asks for them. `blocked` is how many are being held. */
export function sanitizeHtml(raw: string, showImages: boolean) {
  hookLinks();
  const clean = DOMPurify.sanitize(raw, {
    FORBID_TAGS,
    FORBID_ATTR,
    ALLOW_DATA_ATTR: false,
    // aria-hidden would silence the mail for a screen reader; role could fake a control.
    ALLOW_ARIA_ATTR: false,
  });
  const doc = new DOMParser().parseFromString(clean, 'text/html');
  const imgs = [...doc.querySelectorAll('img')];
  imgs.filter((i) => isUnresolvable(i.getAttribute('src'))).forEach((i) => i.remove());
  const remote = imgs.filter((i) => {
    const src = i.getAttribute('src');
    return !isInline(src) && !isUnresolvable(src);
  });
  if (!showImages) remote.forEach(holdImage);
  return { html: doc.body.innerHTML, blocked: showImages ? 0 : remote.length };
}

export const imagesBlockedLabel = (n: number) =>
  n === 1 ? '1 image hidden' : `${n} images hidden`;
