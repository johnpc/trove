import { gunzipSync, gzipSync, strFromU8, strToU8 } from 'fflate';

/** How a sender's HTML is stored on its body row, and read back. A DynamoDB
 * item holds 400 KB, so HTML is kept as written up to 150 KB; past that it is
 * gzipped (markup shrinks 5-10x: DTE's 266 KB bill is ~30 KB) and stored with
 * a `gz:` mark. Only what still will not fit falls back to the text body. One
 * module for both ends — the sync Lambda packs, the app unpacks. */

const PACKED = 'gz:';
/** Too large even packed (USPS Informed Delivery: 200 KB-1 MB of inline scans):
 * the HTML stays at the provider and `messageHtmlUrl` fetches it on open. */
export const AT_PROVIDER = 'at-provider:';
const LIMIT = 150_000;
/** Past this, compressing is not worth the Lambda's time; text it is. */
const MAX_RAW = 4_000_000;

const toBase64 = (bytes: Uint8Array): string => {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
};
const fromBase64 = (s: string): Uint8Array => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** The HTML as it goes on the body row: as written, packed, or AT_PROVIDER
 * (too large to keep); null when the message has none. */
export function packHtml(html: string | null | undefined): string | null {
  if (typeof html !== 'string' || html.length === 0) return null;
  if (html.length <= LIMIT) return html;
  if (html.length > MAX_RAW) return AT_PROVIDER;
  const packed = PACKED + toBase64(gzipSync(strToU8(html), { level: 9 }));
  return packed.length <= LIMIT ? packed : AT_PROVIDER;
}

/** Whether the body row says the HTML waits at the provider. */
export const htmlAtProvider = (stored: string | null | undefined): boolean =>
  stored === AT_PROVIDER;

/** Which body-row field the stored HTML goes in: packed HTML has its own, so a
 * build that predates packing never renders the packed string. */
export const htmlFields = (stored: string | null) =>
  stored?.startsWith(PACKED) || stored === AT_PROVIDER
    ? { bodyHtml: null, bodyHtmlPacked: stored }
    : { bodyHtml: stored, bodyHtmlPacked: null };

/** The HTML as the reader renders it; a damaged pack reads as none (text body). */
export function unpackHtml(stored: string | null | undefined): string | null {
  if (!stored || stored === AT_PROVIDER) return null;
  if (!stored.startsWith(PACKED)) return stored;
  try {
    return strFromU8(gunzipSync(fromBase64(stored.slice(PACKED.length))));
  } catch {
    return null;
  }
}
