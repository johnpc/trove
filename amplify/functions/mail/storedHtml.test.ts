import { describe, expect, it } from 'vitest';
import { AT_PROVIDER, htmlAtProvider, htmlFields, packHtml, unpackHtml } from './storedHtml';

/** Markup the way a bill is: one table repeated, inline styles everywhere. */
const bigHtml = (rows: number) =>
  `<table>${'<tr><td style="font-family:Arial;padding:8px;color:#333">Total due ¢ ✓</td></tr>'.repeat(rows)}</table>`;

describe('packHtml / unpackHtml', () => {
  it('keeps HTML as written up to the limit, and none as none', () => {
    expect(packHtml('<p>hi</p>')).toBe('<p>hi</p>');
    expect(unpackHtml('<p>hi</p>')).toBe('<p>hi</p>');
    expect(packHtml('')).toBeNull();
    expect(packHtml(null)).toBeNull();
    expect(unpackHtml(null)).toBeNull();
  });

  it('packs large HTML small enough to store, and reads it back exactly', () => {
    const html = bigHtml(4000);
    expect(html.length).toBeGreaterThan(150_000);
    const packed = packHtml(html);
    expect(packed?.startsWith('gz:')).toBe(true);
    expect(packed!.length).toBeLessThan(150_000);
    expect(unpackHtml(packed)).toBe(html);
  });

  it('marks the HTML as at the provider when even packed it will not fit, or the raw is huge', () => {
    // Random hex: gzip only halves it, so 400 KB of it stays far past the limit.
    const bytes = crypto.getRandomValues(new Uint8Array(65_536));
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    const random = hex.repeat(1).padEnd(400_000, hex.split('').reverse().join(''));
    expect(packHtml(random)).toBe(AT_PROVIDER);
    expect(packHtml('x'.repeat(4_000_001))).toBe(AT_PROVIDER);
    expect(htmlAtProvider(AT_PROVIDER)).toBe(true);
    expect(htmlAtProvider('gz:abc')).toBe(false);
    expect(unpackHtml(AT_PROVIDER)).toBeNull();
  });

  it('a damaged pack reads as none rather than garbage', () => {
    expect(unpackHtml('gz:not-base64-gzip')).toBeNull();
  });
});

describe('htmlFields', () => {
  it('puts packed HTML in its own field, so an older build never renders the pack', () => {
    expect(htmlFields('gz:abc')).toEqual({ bodyHtml: null, bodyHtmlPacked: 'gz:abc' });
    expect(htmlFields('<p>hi</p>')).toEqual({ bodyHtml: '<p>hi</p>', bodyHtmlPacked: null });
    expect(htmlFields(null)).toEqual({ bodyHtml: null, bodyHtmlPacked: null });
    expect(htmlFields(AT_PROVIDER)).toEqual({ bodyHtml: null, bodyHtmlPacked: AT_PROVIDER });
  });
});
