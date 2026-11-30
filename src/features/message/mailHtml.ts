import DOMPurify from 'dompurify';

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
];
/** `style` goes too: Trove's own typography reads the mail, and a sender's
 * absolute positioning could cover the app's own controls. */
const FORBID_ATTR = ['style', 'srcset', 'background', 'target'];

let hooked = false;
/** Every surviving link opens in a new tab and cannot reach back (`noopener`). */
function hookLinks() {
  if (hooked) return;
  hooked = true;
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.nodeName !== 'A') return;
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener noreferrer');
  });
}

const isRemote = (src: string | null) => /^https?:/i.test(src ?? '');

/** The sender's HTML, safe to render: scripts and styling stripped, links
 * neutered, and remote images held back (they report read receipts) until the
 * reader asks for them. `blocked` is how many are being held. */
export function sanitizeHtml(raw: string, showImages: boolean) {
  hookLinks();
  const clean = DOMPurify.sanitize(raw, {
    FORBID_TAGS,
    FORBID_ATTR,
    ALLOW_DATA_ATTR: false,
  });
  const doc = new DOMParser().parseFromString(clean, 'text/html');
  const remote = [...doc.querySelectorAll('img')].filter((i) => isRemote(i.getAttribute('src')));
  if (!showImages) {
    for (const img of remote) {
      img.removeAttribute('src');
      img.setAttribute('alt', img.getAttribute('alt') || 'Image');
    }
  }
  return { html: doc.body.innerHTML, blocked: showImages ? 0 : remote.length };
}

export const imagesBlockedLabel = (n: number) =>
  n === 1 ? '1 image hidden' : `${n} images hidden`;
