import { describe, expect, it } from 'vitest';
import { imagesBlockedLabel, sanitizeHtml } from './mailHtml';

describe('sanitizeHtml', () => {
  it('drops scripts, inline handlers and styling', () => {
    const { html } = sanitizeHtml(
      '<p onclick="steal()" style="position:fixed">hi</p><script>alert(1)</script>' +
        '<style>body{display:none}</style>',
      true,
    );
    expect(html).toContain('hi');
    expect(html).not.toContain('script');
    expect(html).not.toContain('onclick');
    expect(html).not.toContain('position:fixed');
  });

  it('keeps structure: lists, tables, headings, quotes', () => {
    const { html } = sanitizeHtml(
      '<h2>Week</h2><ul><li>one</li></ul><blockquote>q</blockquote>',
      true,
    );
    expect(html).toContain('<h2>Week</h2>');
    expect(html).toContain('<li>one</li>');
    expect(html).toContain('<blockquote>q</blockquote>');
  });

  it('sends every link to a new tab it cannot reach back from', () => {
    const { html } = sanitizeHtml('<a href="https://x.test/sale" target="_self">Shop</a>', true);
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('holds remote images back and counts them', () => {
    const raw = '<img src="https://x.test/a.png" alt="Banner"><img src="cid:inline">';
    const { html, blocked } = sanitizeHtml(raw, false);
    expect(blocked).toBe(1);
    expect(html).not.toContain('https://x.test/a.png');
    expect(html).toContain('alt="Banner"');
  });

  it('loads them once the reader asks', () => {
    const raw = '<img src="https://x.test/a.png">';
    const { html, blocked } = sanitizeHtml(raw, true);
    expect(blocked).toBe(0);
    expect(html).toContain('https://x.test/a.png');
  });

  it('names an unlabelled hidden image so the gap reads', () => {
    const { html } = sanitizeHtml('<img src="https://x.test/a.png">', false);
    expect(html).toContain('alt="Image"');
  });
});

describe('imagesBlockedLabel', () => {
  it('counts in words', () => {
    expect(imagesBlockedLabel(1)).toBe('1 image hidden');
    expect(imagesBlockedLabel(3)).toBe('3 images hidden');
  });
});
